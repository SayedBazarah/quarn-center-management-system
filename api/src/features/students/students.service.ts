import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Student } from '../../models/student.schema';
import { Branch } from '../../models/branch.schema';
import { Shift } from '../../models/shift.schema';
import { Course } from '../../models/course.schema';
import { Enrollment } from '../../models/enrollment.schema';
import { StudentStatus, EnrollmentStatus } from '../../shared/enums';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '../../core/errors/app.exception';
import { AuthUser } from '../../shared/types';
import { paginate } from '../../shared/dto/pagination.dto';
import { CreateStudentDto, UpdateStudentDto, StudentQuery } from './students.dto';

@Injectable()
export class StudentsService {
  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Branch.name) private readonly branchModel: Model<Branch>,
    @InjectModel(Shift.name) private readonly shiftModel: Model<Shift>,
    @InjectModel(Course.name) private readonly courseModel: Model<Course>,
    @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<Enrollment>,
  ) {}

  async findAll(query: StudentQuery, actor: AuthUser) {
    const filter: FilterQuery<Student> = {};
    if (query.status) filter.status = query.status;
    if (query.branchId) filter.branchId = query.branchId;
    if (query.shiftId) filter.shiftId = query.shiftId;
    if (query.courseId) filter.courseId = query.courseId;
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { phone: { $regex: query.search, $options: 'i' } },
      ];
    }

    // Restrict what the actor may see: Supervisors are limited to their own
    // branch(es); Teachers to students they actively teach. Owner/Admin/others
    // are not narrowed here (capability is still gated by READ.STUDENT).
    await this.applyVisibilityScope(filter, actor, query);

    const [data, total] = await Promise.all([
      this.studentModel
        .find(filter)
        .populate('branchId', 'name')
        .populate('shiftId', 'name startTime endTime registrationFee subscriptionFee')
        .populate('courseId', 'name')
        .sort({ createdAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      this.studentModel.countDocuments(filter),
    ]);
    return paginate(data, total, query);
  }

  async findOne(id: string) {
    const student = await this.studentModel
      .findById(id)
      .populate('branchId', 'name')
      .populate('shiftId', 'name startTime endTime registrationFee subscriptionFee')
      .populate('courseId', 'name')
      .lean();
    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  /** findOne for the GET route, with the actor's visibility scope enforced. */
  async findOneForActor(id: string, actor: AuthUser) {
    const student = await this.findOne(id);
    await this.assertVisible(actor, student);
    return student;
  }

  async create(dto: CreateStudentDto, createdBy: string) {
    await this.assertReferences(dto);
    if (dto.nationalId) {
      const clash = await this.studentModel.exists({ nationalId: dto.nationalId });
      if (clash) throw new ConflictException('A student with this national ID already exists');
    }
    const created = await this.studentModel.create({ ...dto, createdBy });
    return this.findOne(String(created._id));
  }

  async update(id: string, dto: UpdateStudentDto) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');

    // Validate the resulting branch/shift pairing using new-or-existing values.
    await this.assertReferences({
      branchId: dto.branchId ?? String(student.branchId),
      shiftId: dto.shiftId ?? String(student.shiftId),
      courseId: dto.courseId,
    });

    if (dto.nationalId && dto.nationalId !== student.nationalId) {
      const clash = await this.studentModel.exists({
        nationalId: dto.nationalId,
        _id: { $ne: id },
      });
      if (clash) throw new ConflictException('A student with this national ID already exists');
    }

    Object.assign(student, dto);
    await student.save();
    return this.findOne(id);
  }

  async remove(id: string) {
    const res = await this.studentModel.findByIdAndDelete(id).lean();
    if (!res) throw new NotFoundException('Student not found');
    return { message: 'Student deleted successfully' };
  }

  /**
   * Pending students awaiting an approver's decision. Branch-scoped — an Admin
   * sees only their assigned branches; the Owner (super-admin) sees all.
   */
  async findPending(actor: AuthUser) {
    const filter: FilterQuery<Student> = { status: StudentStatus.PENDING };
    if (!actor.isSuperAdmin) filter.branchId = { $in: actor.branchIds };

    return this.studentModel
      .find(filter)
      .populate('branchId', 'name')
      .populate('shiftId', 'name startTime endTime')
      .sort({ createdAt: -1 })
      .lean();
  }

  // --- Lifecycle -------------------------------------------------------------
  async accept(id: string, actor: AuthUser) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');
    // An Admin may only accept students in their own branch(es); Owner bypasses.
    this.assertBranchAccess(actor, student.branchId);
    if (student.status !== StudentStatus.PENDING) {
      throw new BadRequestException('Only pending students can be accepted');
    }
    student.status = StudentStatus.ACTIVE;
    student.acceptedBy = actor.id as any;
    student.acceptedAt = new Date();
    student.rejectedBy = null;
    student.rejectedAt = null;
    student.rejectionReason = undefined;
    await student.save();
    return this.findOne(id);
  }

  async reject(id: string, actor: AuthUser, reason: string) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');
    this.assertBranchAccess(actor, student.branchId);
    if (student.status !== StudentStatus.PENDING) {
      throw new BadRequestException('Only pending students can be rejected');
    }
    student.status = StudentStatus.REJECTED;
    student.rejectedBy = actor.id as any;
    student.rejectedAt = new Date();
    student.rejectionReason = reason;
    await student.save();
    return this.findOne(id);
  }

  async fire(id: string, actorId: string, reason: string) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');
    if (student.fired) throw new BadRequestException('Student is already fired');

    student.fired = true;
    student.firedBy = actorId as any;
    student.firedAt = new Date();
    student.fireReason = reason;
    student.status = StudentStatus.DROPOUT;
    await student.save();
    return this.findOne(id);
  }

  /**
   * Send a student back into the approval queue (→ PENDING). Clears the prior
   * reject/fire/accept lifecycle fields so the student starts a clean review
   * cycle. Branch-scoped like accept/reject.
   *
   * Approvers (ACCEPT.STUDENT / Owner) may re-review any rejected OR dropped-out
   * student. A non-approver (Supervisor) may only resubmit a REJECTED student
   * they themselves registered.
   */
  async review(id: string, actor: AuthUser) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');
    this.assertBranchAccess(actor, student.branchId);

    const isApprover = actor.isSuperAdmin || actor.permissions.includes('ACCEPT.STUDENT');

    if (isApprover) {
      if (student.status !== StudentStatus.REJECTED && student.status !== StudentStatus.DROPOUT) {
        throw new BadRequestException(
          'Only rejected or dropped-out students can be sent for re-review',
        );
      }
    } else {
      if (student.status !== StudentStatus.REJECTED) {
        throw new BadRequestException('Only rejected students can be resubmitted');
      }
      if (String(student.createdBy ?? '') !== actor.id) {
        throw new ForbiddenException('You can only resubmit students you registered');
      }
    }
    student.status = StudentStatus.PENDING;
    student.rejectedBy = null;
    student.rejectedAt = null;
    student.rejectionReason = undefined;
    student.fired = false;
    student.firedBy = null;
    student.firedAt = null;
    student.fireReason = undefined;
    student.acceptedBy = null;
    student.acceptedAt = null;
    await student.save();
    return this.findOne(id);
  }

  async reactivate(id: string) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');
    if (!student.fired) throw new BadRequestException('Student is not fired');

    student.fired = false;
    student.firedBy = null;
    student.firedAt = null;
    student.fireReason = undefined;
    student.status = StudentStatus.ACTIVE;
    await student.save();
    return this.findOne(id);
  }

  async graduate(id: string) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');

    student.status = StudentStatus.GRADUATED;
    student.graduatedAt = new Date();
    await student.save();
    return this.findOne(id);
  }

  // --- Visibility scoping ----------------------------------------------------

  /**
   * Narrows a student list query to what the actor may see:
   * - Supervisor: only students in their assigned branch(es).
   * - Teacher: only students with an ACTIVE enrollment they teach.
   * The Owner (super-admin), Admin and any other role are not narrowed here.
   */
  private async applyVisibilityScope(
    filter: FilterQuery<Student>,
    actor: AuthUser,
    query: StudentQuery,
  ) {
    if (actor.isSuperAdmin) return;

    if (actor.roleName === 'Supervisor') {
      // Honor a requested branch only if it's one of the supervisor's; otherwise
      // fall back to all of their branches.
      const requested = query.branchId ? String(query.branchId) : '';
      filter.branchId =
        requested && actor.branchIds.some((b) => String(b) === requested)
          ? requested
          : { $in: actor.branchIds };
      return;
    }

    if (actor.roleName === 'Teacher') {
      const enrollments = await this.enrollmentModel
        .find({ teacherId: actor.id, status: EnrollmentStatus.ACTIVE })
        .select('studentId')
        .lean();
      filter._id = { $in: enrollments.map((e) => e.studentId) };
    }
  }

  /**
   * Guards a single-student read against the same scope as the list: a
   * Supervisor may only view students in their branch(es); a Teacher only
   * students they actively teach. Throws Forbidden otherwise (Owner bypasses).
   */
  private async assertVisible(actor: AuthUser, student: any) {
    if (actor.isSuperAdmin) return;

    if (actor.roleName === 'Supervisor') {
      const branchId = String(student.branchId?._id ?? student.branchId ?? '');
      if (!actor.branchIds.some((b) => String(b) === branchId)) {
        throw new ForbiddenException('You can only view students in your assigned branch(es)');
      }
      return;
    }

    if (actor.roleName === 'Teacher') {
      const taught = await this.enrollmentModel.exists({
        studentId: student._id,
        teacherId: actor.id,
        status: EnrollmentStatus.ACTIVE,
      });
      if (!taught) {
        throw new ForbiddenException('You can only view students you actively teach');
      }
    }
  }

  // ---------------------------------------------------------------------------

  /**
   * Enforces "an Admin can only accept/reject students in their own branch(es)".
   * The Owner (super-admin) bypasses. Capability (who may accept at all) is gated
   * separately by the ACCEPT.STUDENT permission on the controller.
   */
  private assertBranchAccess(actor: AuthUser, branchId: unknown) {
    if (actor.isSuperAdmin) return;
    const target = branchId ? String(branchId) : '';
    if (!target || !actor.branchIds.some((b) => String(b) === target)) {
      throw new ForbiddenException(
        'You can only manage students in your assigned branch(es)',
      );
    }
  }

  /** Validates that all referenced docs exist and the shift belongs to the branch. */
  private async assertReferences(refs: { branchId?: string; shiftId?: string; courseId?: string }) {
    if (refs.branchId) {
      const branch = await this.branchModel.exists({ _id: refs.branchId });
      if (!branch) throw new BadRequestException('Branch does not exist');
    }
    if (refs.shiftId) {
      const shift = await this.shiftModel.findById(refs.shiftId).select('branchId').lean();
      if (!shift) throw new BadRequestException('Shift does not exist');
      if (refs.branchId && String(shift.branchId) !== String(refs.branchId)) {
        throw new BadRequestException('Shift does not belong to the selected branch');
      }
    }
    if (refs.courseId) {
      const course = await this.courseModel.exists({ _id: refs.courseId });
      if (!course) throw new BadRequestException('Course does not exist');
    }
  }
}


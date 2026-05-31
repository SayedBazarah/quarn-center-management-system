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

  /**
   * From a set of student ids, return only those the actor is allowed to see
   * (same visibility rules as the list). Used by cross-student aggregates such
   * as "who is absent today". Owner/Admin get the full subset; Supervisor is
   * narrowed to their branches, Teacher to actively-taught/self-created.
   */
  async filterVisibleStudentIds(ids: string[], actor: AuthUser): Promise<string[]> {
    if (!ids.length) return [];
    const scope: FilterQuery<Student> = {};
    await this.applyVisibilityScope(scope, actor, {} as StudentQuery);
    const docs = await this.studentModel
      .find({ $and: [{ _id: { $in: ids } }, scope] })
      .select('_id')
      .lean();
    return docs.map((d) => String(d._id));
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

  async update(id: string, dto: UpdateStudentDto, actor: AuthUser) {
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

    const isApprover = actor.isSuperAdmin || actor.permissions.includes('ACCEPT.STUDENT');

    // Non-approver edits stage as pendingChange instead of mutating directly. A
    // PENDING student (still in the create-approval queue) is a special case:
    // the student isn't live yet, so apply directly — the existing accept flow
    // covers it. Same for the requester's own pending student.
    if (!isApprover && student.status !== StudentStatus.PENDING) {
      student.pendingChange = {
        changes: dto as Record<string, unknown>,
        requestedBy: actor.id as any,
        requestedAt: new Date(),
      };
      await student.save();
      return this.findOne(id);
    }

    // Approver path (or pending-student path): apply directly, discard any
    // stale pendingChange that an approver is implicitly overriding.
    Object.assign(student, dto);
    if (student.pendingChange) student.pendingChange = null;
    await student.save();
    return this.findOne(id);
  }

  async remove(id: string) {
    const res = await this.studentModel.findByIdAndDelete(id).lean();
    if (!res) throw new NotFoundException('Student not found');
    return { message: 'Student deleted successfully' };
  }

  /**
   * Students awaiting an approver's decision — either a brand-new PENDING
   * create OR a live student with a staged pendingChange (Teacher/Supervisor
   * edit). Branch-scoped: Admin only sees their assigned branches; Owner sees
   * all. The frontend uses `pendingChange` presence to render the diff card.
   */
  async findPending(actor: AuthUser) {
    const filter: FilterQuery<Student> = {
      $or: [{ status: StudentStatus.PENDING }, { pendingChange: { $ne: null } }],
    };
    if (!actor.isSuperAdmin) filter.branchId = { $in: actor.branchIds };

    return this.studentModel
      .find(filter)
      .populate('branchId', 'name')
      .populate('shiftId', 'name startTime endTime')
      .populate('pendingChange.requestedBy', 'name username')
      .sort({ updatedAt: -1 })
      .lean();
  }

  // --- Lifecycle -------------------------------------------------------------
  /**
   * Two things accept can do, depending on the student's state:
   *  (a) PENDING create → ACTIVE (the original approval flow).
   *  (b) Any state + pendingChange present → apply the staged edit, then clear
   *      pendingChange. The student keeps its current status.
   * Branch-scoped (Owner bypasses).
   */
  async accept(id: string, actor: AuthUser) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');
    this.assertBranchAccess(actor, student.branchId);

    const hasPendingChange = !!student.pendingChange;
    if (student.status !== StudentStatus.PENDING && !hasPendingChange) {
      throw new BadRequestException('Nothing to accept on this student');
    }

    if (hasPendingChange) {
      // Re-validate references on the proposed changes against the resulting
      // (post-apply) shape before mutating.
      const changes = student.pendingChange!.changes as Partial<CreateStudentDto>;
      await this.assertReferences({
        branchId: (changes.branchId as string | undefined) ?? String(student.branchId),
        shiftId: (changes.shiftId as string | undefined) ?? String(student.shiftId),
        courseId: changes.courseId as string | undefined,
      });
      Object.assign(student, changes);
      student.pendingChange = null;
    }

    if (student.status === StudentStatus.PENDING) {
      student.status = StudentStatus.ACTIVE;
      student.acceptedBy = actor.id as any;
      student.acceptedAt = new Date();
      student.rejectedBy = null;
      student.rejectedAt = null;
      student.rejectionReason = undefined;
    }

    await student.save();
    return this.findOne(id);
  }

  /**
   * Mirror of accept: rejects a PENDING create (→ REJECTED) OR discards a
   * pendingChange (student keeps its current state, edit is dropped).
   */
  async reject(id: string, actor: AuthUser, reason: string) {
    const student = await this.studentModel.findById(id);
    if (!student) throw new NotFoundException('Student not found');
    this.assertBranchAccess(actor, student.branchId);

    const hasPendingChange = !!student.pendingChange;
    if (student.status !== StudentStatus.PENDING && !hasPendingChange) {
      throw new BadRequestException('Nothing to reject on this student');
    }

    if (hasPendingChange && student.status !== StudentStatus.PENDING) {
      // Edit-pending: discard the staged change. Reason is stored only on a
      // status-rejection — for an edit-rejection we just drop it.
      student.pendingChange = null;
      await student.save();
      return this.findOne(id);
    }

    student.status = StudentStatus.REJECTED;
    student.rejectedBy = actor.id as any;
    student.rejectedAt = new Date();
    student.rejectionReason = reason;
    // A pending student with both a status to reject AND a stale pendingChange:
    // discard the change too so the rejected student has no orphan edit.
    if (student.pendingChange) student.pendingChange = null;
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
      // A Teacher sees students they actively teach AND students they
      // themselves created (so a Teacher's own PENDING create stays visible
      // to them, even before any enrollment exists).
      const enrollments = await this.enrollmentModel
        .find({ teacherId: actor.id, status: EnrollmentStatus.ACTIVE })
        .select('studentId')
        .lean();
      filter._id = { $in: enrollments.map((e) => e.studentId) };
      filter.$or = [{ _id: filter._id }, { createdBy: actor.id }];
      delete filter._id;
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
      // Match the list scope: actively-taught OR self-created.
      if (String(student.createdBy ?? '') === actor.id) return;
      const taught = await this.enrollmentModel.exists({
        studentId: student._id,
        teacherId: actor.id,
        status: EnrollmentStatus.ACTIVE,
      });
      if (!taught) {
        throw new ForbiddenException('You can only view students you actively teach or registered');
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


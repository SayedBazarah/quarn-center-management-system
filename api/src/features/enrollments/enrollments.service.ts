import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Enrollment } from '../../models/enrollment.schema';
import { Student } from '../../models/student.schema';
import { Course } from '../../models/course.schema';
import { User } from '../../models/user.schema';
import { EnrollmentStatus, StudentStatus } from '../../shared/enums';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '../../core/errors/app.exception';
import { AuthUser } from '../../shared/types';
import {
  CreateEnrollmentDto,
  EnrollmentQuery,
  UpdateEnrollmentDto,
  AddNoteDto,
} from './enrollments.dto';

@Injectable()
export class EnrollmentsService {
  constructor(
    @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Course.name) private readonly courseModel: Model<Course>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async findAll(query: EnrollmentQuery) {
    const filter: FilterQuery<Enrollment> = {};
    if (query.studentId) filter.studentId = query.studentId;
    if (query.courseId) filter.courseId = query.courseId;
    if (query.adminId) filter.adminId = query.adminId;
    if (query.teacherId) filter.teacherId = query.teacherId;
    if (query.status) filter.status = query.status;

    return this.enrollmentModel
      .find(filter)
      .populate({
        path: 'studentId',
        select: 'name phone status avatar branchId shiftId',
        populate: [
          { path: 'branchId', select: 'name' },
          { path: 'shiftId', select: 'name' },
        ],
      })
      .populate('courseId', 'name duration durationUnit price isLevel')
      .populate('adminId', 'name username')
      .populate('teacherId', 'name username')
      .populate('notes.authorId', 'name')
      .sort({ enrolledAt: -1 })
      .lean();
  }

  /**
   * Enrollments awaiting an approver's decision: either still PENDING (a new
   * enrollment a Supervisor created) or carrying a staged admin/teacher change.
   * Branch-scoped — an Admin sees only their branches; the Owner sees all.
   */
  async findPending(actor: AuthUser) {
    const filter: FilterQuery<Enrollment> = {
      $or: [{ status: EnrollmentStatus.PENDING }, { pendingChange: { $ne: null } }],
    };

    if (!actor.isSuperAdmin) {
      const students = await this.studentModel
        .find({ branchId: { $in: actor.branchIds } })
        .select('_id')
        .lean();
      filter.studentId = { $in: students.map((s) => s._id) };
    }

    return this.enrollmentModel
      .find(filter)
      .populate({
        path: 'studentId',
        select: 'name phone status avatar branchId shiftId',
        populate: [
          { path: 'branchId', select: 'name' },
          { path: 'shiftId', select: 'name' },
        ],
      })
      .populate('courseId', 'name duration durationUnit price isLevel')
      .populate('adminId', 'name username')
      .populate('teacherId', 'name username')
      .populate('pendingChange.adminId', 'name username')
      .populate('pendingChange.teacherId', 'name username')
      .populate('pendingChange.requestedBy', 'name username')
      .sort({ updatedAt: -1 })
      .lean();
  }

  async findOne(id: string) {
    const enrollment = await this.enrollmentModel
      .findById(id)
      .populate('studentId', 'name phone')
      .populate('courseId', 'name duration durationUnit price isLevel')
      .populate('adminId', 'name username')
      .populate('teacherId', 'name username')
      .populate('notes.authorId', 'name')
      .lean();
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    return enrollment;
  }

  async create(dto: CreateEnrollmentDto, actor: AuthUser) {
    const [student, course] = await Promise.all([
      this.studentModel.findById(dto.studentId).select('branchId status').lean(),
      this.courseModel.findById(dto.courseId).select('isLevel').lean(),
    ]);
    if (!student) throw new BadRequestException('Student does not exist');
    if (!course) throw new BadRequestException('Course does not exist');

    // Only staff assigned to the student's branch may enroll (Owner bypasses).
    this.assertBranchAccess(actor, student.branchId);

    // A student must be accepted (active) before they can be enrolled.
    if (student.status !== StudentStatus.ACTIVE) {
      throw new BadRequestException(
        'Student must be accepted (active) before they can be enrolled in a course.',
      );
    }

    await this.assertStaff(dto.adminId, dto.teacherId);

    // One open enrollment per type: a student may have one open level AND one
    // open course at a time. The current open enrollment of the SAME type
    // (level vs course) must be finished (completed/dropped) — or a pending one
    // resolved — before they can be enrolled in another of that type.
    const isLevel = !!course.isLevel;
    const openEnrollments = await this.enrollmentModel
      .find({
        studentId: dto.studentId,
        status: { $in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.PENDING] },
      })
      .populate('courseId', 'isLevel')
      .lean();
    const sameTypeOpen = openEnrollments.some(
      (e) => !!(e.courseId as any)?.isLevel === isLevel,
    );
    if (sameTypeOpen) {
      throw new ConflictException(
        isLevel
          ? 'Student already has an active or pending level. Resolve it before enrolling in a new level.'
          : 'Student already has an active or pending course enrollment. Resolve it before enrolling in a new course.',
      );
    }

    // Approvers (Admin/Owner) enroll directly; everyone else (Supervisor) creates
    // a PENDING enrollment that an approver must accept before it goes live.
    const approver = this.isApprover(actor);
    const created = await this.enrollmentModel.create({
      ...dto,
      status: approver ? EnrollmentStatus.ACTIVE : EnrollmentStatus.PENDING,
      createdBy: actor.id,
      ...(approver ? { acceptedBy: actor.id, acceptedAt: new Date() } : {}),
    });
    return this.findOne(String(created._id));
  }

  async update(id: string, dto: UpdateEnrollmentDto, actor: AuthUser) {
    const enrollment = await this.enrollmentModel.findById(id);
    if (!enrollment) throw new NotFoundException('Enrollment not found');

    // Same branch rule as enrolling: only in-branch staff may reassign (Owner bypasses).
    await this.assertEnrollmentBranchAccess(actor, enrollment);

    // A rejected enrollment is terminal: it can't be edited (admin/teacher/status)
    // or re-queued for approval. Re-enroll the student with a new enrollment
    // instead (a rejected enrollment doesn't count as an open one).
    if (enrollment.status === EnrollmentStatus.REJECTED) {
      throw new BadRequestException(
        'This enrollment was rejected and can no longer be changed. Create a new enrollment to re-enroll the student.',
      );
    }

    await this.assertStaff(
      dto.adminId === null ? undefined : dto.adminId,
      dto.teacherId === null ? undefined : dto.teacherId,
    );

    // Non-approvers (Supervisor) can't change lifecycle status, and their
    // admin/teacher changes on a LIVE enrollment are staged for approval rather
    // than applied. (Edits to their own still-pending enrollment apply directly,
    // since the whole enrollment is approved together.)
    if (!this.isApprover(actor)) {
      return this.proposeChange(enrollment, dto, actor);
    }

    if (dto.status) {
      enrollment.status = dto.status as EnrollmentStatus;
      enrollment.completedAt = dto.status === EnrollmentStatus.COMPLETED ? new Date() : null;
    }

    // Assignment changes leave an automatic audit note on the enrollment.
    if (dto.adminId !== undefined && String(dto.adminId ?? '') !== String(enrollment.adminId ?? '')) {
      const from = await this.staffName(enrollment.adminId);
      const to = await this.staffName(dto.adminId);
      this.pushSystemNote(enrollment, `Admin changed from ${from} to ${to}`, actor.id);
      enrollment.adminId = (dto.adminId ?? null) as any;
    }
    if (
      dto.teacherId !== undefined &&
      String(dto.teacherId ?? '') !== String(enrollment.teacherId ?? '')
    ) {
      const from = await this.staffName(enrollment.teacherId);
      const to = await this.staffName(dto.teacherId);
      this.pushSystemNote(enrollment, `Teacher changed from ${from} to ${to}`, actor.id);
      enrollment.teacherId = (dto.teacherId ?? null) as any;
    }

    // A direct change by an approver supersedes any change awaiting approval.
    if (enrollment.pendingChange) enrollment.pendingChange = null;

    await enrollment.save();
    return this.findOne(id);
  }

  /** Non-approver update path: stage (or, for a pending enrollment, apply) changes. */
  private async proposeChange(enrollment: Enrollment, dto: UpdateEnrollmentDto, actor: AuthUser) {
    // A Supervisor may REQUEST to complete an active enrollment; an approver must
    // accept before it actually completes (reject leaves it active as-is). Other
    // status changes remain approver-only.
    if (dto.status) {
      if (dto.status !== EnrollmentStatus.COMPLETED) {
        throw new ForbiddenException(
          'You can only request to mark an enrollment as completed; an admin handles other status changes.',
        );
      }
      if (enrollment.status !== EnrollmentStatus.ACTIVE) {
        throw new BadRequestException('Only an active enrollment can be marked as completed.');
      }
      enrollment.pendingChange = {
        status: EnrollmentStatus.COMPLETED,
        requestedBy: actor.id as any,
        requestedAt: new Date(),
      } as any;
      this.pushSystemNote(
        enrollment,
        'Requested to mark the enrollment as completed (awaiting approval).',
        actor.id,
      );
      await enrollment.save();
      return this.findOne(String(enrollment._id));
    }

    const wantsChange = dto.adminId !== undefined || dto.teacherId !== undefined;
    if (!wantsChange) return this.findOne(String(enrollment._id));

    // The enrollment is still awaiting approval — edits to it apply directly,
    // because the approver reviews the final state when accepting it.
    if (enrollment.status === EnrollmentStatus.PENDING) {
      if (dto.adminId !== undefined) enrollment.adminId = (dto.adminId ?? null) as any;
      if (dto.teacherId !== undefined) enrollment.teacherId = (dto.teacherId ?? null) as any;
      await enrollment.save();
      return this.findOne(String(enrollment._id));
    }

    // Live enrollment — stage the full desired assignment for an approver to apply.
    const nextAdmin =
      dto.adminId !== undefined ? dto.adminId : enrollment.adminId ? String(enrollment.adminId) : null;
    const nextTeacher =
      dto.teacherId !== undefined
        ? dto.teacherId
        : enrollment.teacherId
          ? String(enrollment.teacherId)
          : null;
    enrollment.pendingChange = {
      adminId: (nextAdmin ?? null) as any,
      teacherId: (nextTeacher ?? null) as any,
      requestedBy: actor.id as any,
      requestedAt: new Date(),
    } as any;
    this.pushSystemNote(enrollment, 'Requested an admin/teacher change (awaiting approval).', actor.id);
    await enrollment.save();
    return this.findOne(String(enrollment._id));
  }

  async addNote(id: string, dto: AddNoteDto, authorId: string) {
    const enrollment = await this.enrollmentModel.findById(id);
    if (!enrollment) throw new NotFoundException('Enrollment not found');

    enrollment.notes.push({ text: dto.text, authorId: authorId as any, system: false } as any);
    await enrollment.save();
    return this.findOne(id);
  }

  async remove(id: string, actor: AuthUser) {
    const enrollment = await this.enrollmentModel.findById(id);
    if (!enrollment) throw new NotFoundException('Enrollment not found');

    // Same branch rule as enrolling: only in-branch staff may un-enroll (Owner bypasses).
    await this.assertEnrollmentBranchAccess(actor, enrollment);

    await this.enrollmentModel.deleteOne({ _id: id });
    return { message: 'Enrollment removed successfully' };
  }

  // --- Approval --------------------------------------------------------------
  /**
   * Approve whatever is awaiting a decision on this enrollment: a PENDING new
   * enrollment becomes ACTIVE; a staged admin/teacher change is applied.
   */
  async accept(id: string, actor: AuthUser) {
    const enrollment = await this.enrollmentModel.findById(id);
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    await this.assertEnrollmentBranchAccess(actor, enrollment);

    if (enrollment.status === EnrollmentStatus.PENDING) {
      enrollment.status = EnrollmentStatus.ACTIVE;
      enrollment.acceptedBy = actor.id as any;
      enrollment.acceptedAt = new Date();
      enrollment.rejectedBy = null;
      enrollment.rejectedAt = null;
      enrollment.rejectionReason = undefined;
      this.pushSystemNote(enrollment, 'Enrollment approved.', actor.id);
      await enrollment.save();
      return this.findOne(id);
    }

    if (enrollment.pendingChange) {
      const pc = enrollment.pendingChange;

      // A requested status change (e.g. completion) takes precedence.
      if (pc.status) {
        enrollment.status = pc.status as EnrollmentStatus;
        enrollment.completedAt = pc.status === EnrollmentStatus.COMPLETED ? new Date() : null;
        this.pushSystemNote(enrollment, 'Completion approved.', actor.id);
        enrollment.pendingChange = null;
        await enrollment.save();
        return this.findOne(id);
      }

      if (String(pc.adminId ?? '') !== String(enrollment.adminId ?? '')) {
        const from = await this.staffName(enrollment.adminId);
        const to = await this.staffName(pc.adminId);
        this.pushSystemNote(enrollment, `Admin changed from ${from} to ${to} (approved)`, actor.id);
        enrollment.adminId = (pc.adminId ?? null) as any;
      }
      if (String(pc.teacherId ?? '') !== String(enrollment.teacherId ?? '')) {
        const from = await this.staffName(enrollment.teacherId);
        const to = await this.staffName(pc.teacherId);
        this.pushSystemNote(enrollment, `Teacher changed from ${from} to ${to} (approved)`, actor.id);
        enrollment.teacherId = (pc.teacherId ?? null) as any;
      }
      enrollment.pendingChange = null;
      await enrollment.save();
      return this.findOne(id);
    }

    throw new BadRequestException('This enrollment has nothing awaiting approval');
  }

  /** Reject a PENDING enrollment (→ REJECTED) or discard a staged change. */
  async reject(id: string, actor: AuthUser, reason: string) {
    const enrollment = await this.enrollmentModel.findById(id);
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    await this.assertEnrollmentBranchAccess(actor, enrollment);

    if (enrollment.status === EnrollmentStatus.PENDING) {
      enrollment.status = EnrollmentStatus.REJECTED;
      enrollment.rejectedBy = actor.id as any;
      enrollment.rejectedAt = new Date();
      enrollment.rejectionReason = reason;
      this.pushSystemNote(enrollment, `Enrollment rejected: ${reason}`, actor.id);
      await enrollment.save();
      return this.findOne(id);
    }

    if (enrollment.pendingChange) {
      const kind = enrollment.pendingChange.status
        ? 'Completion request'
        : 'Requested admin/teacher change';
      this.pushSystemNote(enrollment, `${kind} rejected: ${reason}`, actor.id);
      enrollment.pendingChange = null;
      await enrollment.save();
      return this.findOne(id);
    }

    throw new BadRequestException('This enrollment has nothing awaiting approval');
  }

  // ---------------------------------------------------------------------------
  /** Approvers (Owner or anyone with ACCEPT.ENROLLMENT) act without approval. */
  private isApprover(actor: AuthUser): boolean {
    return actor.isSuperAdmin || actor.permissions.includes('ACCEPT.ENROLLMENT');
  }

  private pushSystemNote(enrollment: Enrollment, text: string, actorId: string) {
    enrollment.notes.push({ text, authorId: actorId as any, system: true } as any);
  }

  /**
   * Enforces "only admins/teachers in the student's branch can enroll/manage".
   * The Owner (super-admin) bypasses; everyone else must be assigned to the
   * student's branch. Capability (who may enroll at all) is gated separately by
   * the CREATE/UPDATE/DELETE.ENROLLMENT permission on the controller.
   */
  private assertBranchAccess(actor: AuthUser, branchId: unknown) {
    if (actor.isSuperAdmin) return;
    const target = branchId ? String(branchId) : '';
    if (!target || !actor.branchIds.some((b) => String(b) === target)) {
      throw new ForbiddenException(
        "You can only manage enrollments for students in your assigned branch(es)",
      );
    }
  }

  /** Resolves an enrollment's student branch, then applies `assertBranchAccess`. */
  private async assertEnrollmentBranchAccess(actor: AuthUser, enrollment: Enrollment) {
    if (actor.isSuperAdmin) return;
    const student = await this.studentModel
      .findById(enrollment.studentId)
      .select('branchId')
      .lean();
    this.assertBranchAccess(actor, student?.branchId);
  }

  private async assertStaff(adminId?: string, teacherId?: string) {
    if (adminId) {
      const admin = await this.userModel.exists({ _id: adminId });
      if (!admin) throw new BadRequestException('Assigned admin (user) does not exist');
    }
    if (teacherId) {
      const teacher = await this.userModel.exists({ _id: teacherId });
      if (!teacher) throw new BadRequestException('Assigned teacher (user) does not exist');
    }
  }

  private async staffName(userId?: any): Promise<string> {
    if (!userId) return 'Unassigned';
    const user = await this.userModel.findById(userId).select('name').lean();
    return user?.name ?? 'Unknown';
  }
}

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Student } from '../../models/student.schema';
import { User } from '../../models/user.schema';
import { Role } from '../../models/role.schema';
import { Branch } from '../../models/branch.schema';
import { Shift } from '../../models/shift.schema';
import { Payment } from '../../models/payment.schema';
import { Enrollment } from '../../models/enrollment.schema';
import { Attendance } from '../../models/attendance.schema';
import { ActivityLog } from '../../models/activity-log.schema';
import { AuthUser } from '../../shared/types';
import { EnrollmentStatus, PaymentType, StudentStatus } from '../../shared/enums';

// Mirrors branches.service: non-Owner roles in this set are restricted to
// their assigned branchIds for branch-scoped views.
const SCOPED_ROLES = new Set(['Admin', 'Supervisor', 'Teacher']);

import { ReportRangeQuery } from './reports.dto';

const DEFAULT_RANGE_DAYS = 30;

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    @InjectModel(Branch.name) private readonly branchModel: Model<Branch>,
    @InjectModel(Payment.name) private readonly paymentModel: Model<Payment>,
    @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(Attendance.name) private readonly attendanceModel: Model<Attendance>,
    @InjectModel(ActivityLog.name) private readonly activityLogModel: Model<ActivityLog>,
    @InjectModel(Shift.name) private readonly shiftModel: Model<Shift>,
  ) {}

  // -------------------------------------------------------------------------
  // STUDENTS — totals, per-branch, per-status, new in range, re-reviewed
  // -------------------------------------------------------------------------
  async studentsReport(query: ReportRangeQuery) {
    const { from, to } = resolveRange(query);

    // Optional branch filter: scope every aggregation below to a single
    // branch. For audit-log counters (which only carry the resourceId), we
    // pre-fetch the relevant student + enrollment IDs in that branch so we
    // can constrain them by `resourceId: { $in: [...] }`.
    const branchObjectId = query.branchId ? new Types.ObjectId(query.branchId) : null;
    const studentMatch: Record<string, any> = branchObjectId ? { branchId: branchObjectId } : {};

    let studentIdsInBranch: Types.ObjectId[] | null = null;
    let enrollmentIdsInBranch: Types.ObjectId[] | null = null;
    if (branchObjectId) {
      const studentsInBranch = await this.studentModel
        .find({ branchId: branchObjectId })
        .select('_id')
        .lean();
      studentIdsInBranch = studentsInBranch.map((s: any) => s._id);
      const enrollmentsInBranch = await this.enrollmentModel
        .find({ studentId: { $in: studentIdsInBranch } })
        .select('_id')
        .lean();
      enrollmentIdsInBranch = enrollmentsInBranch.map((e: any) => e._id);
    }

    const reviewedFilter: Record<string, any> = {
      action: 'REVIEW.STUDENT',
      createdAt: { $gte: from, $lte: to },
    };
    if (studentIdsInBranch) reviewedFilter.resourceId = { $in: studentIdsInBranch };

    const enrollmentUpdateFilter: Record<string, any> = {
      action: 'UPDATE.ENROLLMENT',
      createdAt: { $gte: from, $lte: to },
    };
    if (enrollmentIdsInBranch) enrollmentUpdateFilter.resourceId = { $in: enrollmentIdsInBranch };

    const enrollmentScope: Record<string, any> = studentIdsInBranch
      ? { studentId: { $in: studentIdsInBranch } }
      : {};

    const [
      total,
      byStatusAgg,
      byBranchAgg,
      newCount,
      reviewedCount,
      enrollmentsTotal,
      enrollmentsPending,
      enrollmentsNewInRange,
      enrollmentsUpdatedInRange,
      lateByBranchAgg,
      lateByShiftAgg,
    ] = await Promise.all([
      this.studentModel.countDocuments(studentMatch),
      this.studentModel.aggregate([
        ...(branchObjectId ? [{ $match: studentMatch }] : []),
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.studentModel.aggregate([
        ...(branchObjectId ? [{ $match: studentMatch }] : []),
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
        { $lookup: { from: 'branches', localField: '_id', foreignField: '_id', as: 'branch' } },
        { $project: { branchId: '$_id', count: 1, name: { $arrayElemAt: ['$branch.name', 0] } } },
        { $sort: { count: -1 as -1 } },
      ]),
      this.studentModel.countDocuments({
        ...studentMatch,
        createdAt: { $gte: from, $lte: to },
      }),
      this.activityLogModel.countDocuments(reviewedFilter),
      // --- Enrollment stats -------------------------------------------------
      this.enrollmentModel.countDocuments(enrollmentScope),
      this.enrollmentModel.countDocuments({ ...enrollmentScope, status: EnrollmentStatus.PENDING }),
      this.enrollmentModel.countDocuments({
        ...enrollmentScope,
        createdAt: { $gte: from, $lte: to },
      }),
      this.activityLogModel.countDocuments(enrollmentUpdateFilter),
      // --- Late students breakdown -----------------------------------------
      this.studentModel.aggregate([
        { $match: { ...studentMatch, status: StudentStatus.LATE } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
        { $lookup: { from: 'branches', localField: '_id', foreignField: '_id', as: 'branch' } },
        { $project: { branchId: '$_id', count: 1, name: { $arrayElemAt: ['$branch.name', 0] } } },
        { $sort: { count: -1 as -1 } },
      ]),
      this.studentModel.aggregate([
        { $match: { ...studentMatch, status: StudentStatus.LATE } },
        {
          $group: {
            _id: '$shiftId',
            count: { $sum: 1 },
            // All LATE students sharing a shift necessarily share its branch.
            branchId: { $first: '$branchId' },
          },
        },
        { $lookup: { from: 'shifts', localField: '_id', foreignField: '_id', as: 'shift' } },
        { $lookup: { from: 'branches', localField: 'branchId', foreignField: '_id', as: 'branch' } },
        {
          $project: {
            shiftId: '$_id',
            count: 1,
            shiftName: { $arrayElemAt: ['$shift.name', 0] },
            branchName: { $arrayElemAt: ['$branch.name', 0] },
          },
        },
        { $sort: { count: -1 as -1 } },
      ]),
    ]);

    const byStatus = Object.fromEntries(
      byStatusAgg.map((row: any) => [String(row._id ?? 'UNKNOWN'), row.count as number]),
    );
    const knownStatuses: StudentStatus[] = [
      StudentStatus.PENDING,
      StudentStatus.ACTIVE,
      StudentStatus.LATE,
      StudentStatus.GRADUATED,
      StudentStatus.DROPOUT,
      StudentStatus.REJECTED,
    ];
    const statusBreakdown = knownStatuses.map((status) => ({
      status,
      count: byStatus[status] ?? 0,
    }));

    return {
      range: { from: from.toISOString(), to: to.toISOString() },
      total,
      newInRange: newCount,
      reviewedInRange: reviewedCount,
      byStatus: statusBreakdown,
      byBranch: byBranchAgg.map((row: any) => ({
        branchId: String(row.branchId ?? ''),
        name: row.name ?? '—',
        count: row.count as number,
      })),
      enrollments: {
        total: enrollmentsTotal,
        pending: enrollmentsPending,
        newInRange: enrollmentsNewInRange,
        updatedInRange: enrollmentsUpdatedInRange,
      },
      late: {
        byBranch: lateByBranchAgg.map((row: any) => ({
          branchId: String(row.branchId ?? ''),
          name: row.name ?? '—',
          count: row.count as number,
        })),
        byShift: lateByShiftAgg.map((row: any) => ({
          shiftId: String(row.shiftId ?? ''),
          shiftName: row.shiftName ?? '—',
          branchName: row.branchName ?? '—',
          count: row.count as number,
        })),
      },
    };
  }

  // -------------------------------------------------------------------------
  // BRANCHES — per-branch operational snapshot: totals, today absent, fired,
  // new students, changes in range, plus a this-month finance summary. Scoped
  // to the actor's assigned branches for non-Owner roles (SCOPED_ROLES).
  // -------------------------------------------------------------------------
  async branchesReport(query: ReportRangeQuery, actor?: AuthUser) {
    const { from, to } = resolveRange(query);

    const today = new Date();
    const todayYmd = toDateOnly(today);
    const currentMonthPeriod = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    // Apply branch scoping. Owner / unscoped roles see all branches.
    // When the caller picks an explicit branchId, narrow further — but reject
    // (empty result) if it's outside their scoped set.
    const branchFilter: Record<string, any> = {};
    const isScoped = !!(actor && SCOPED_ROLES.has(actor.roleName ?? ''));
    const scopedIds = isScoped ? (actor!.branchIds ?? []).map((b) => String(b)) : null;
    if (query.branchId) {
      if (scopedIds && !scopedIds.includes(query.branchId)) {
        return {
          range: { from: from.toISOString(), to: to.toISOString() },
          today: todayYmd,
          currentMonth: currentMonthPeriod,
          branches: [],
        };
      }
      branchFilter._id = new Types.ObjectId(query.branchId);
    } else if (scopedIds) {
      branchFilter._id = { $in: scopedIds };
    }

    // Optional shift filter — shifts belong to one branch, so picking a shift
    // implicitly narrows the report to that branch. If both branchId and
    // shiftId are set and disagree, return empty (mismatch).
    const shiftObjectId = query.shiftId ? new Types.ObjectId(query.shiftId) : null;
    if (shiftObjectId) {
      const shift = await this.shiftModel.findById(shiftObjectId).select('branchId').lean();
      if (!shift) {
        return {
          range: { from: from.toISOString(), to: to.toISOString() },
          today: todayYmd,
          currentMonth: currentMonthPeriod,
          branches: [],
        };
      }
      const shiftBranchId = (shift as any).branchId;
      if (
        (query.branchId && String(shiftBranchId) !== query.branchId) ||
        (scopedIds && !scopedIds.includes(String(shiftBranchId)))
      ) {
        return {
          range: { from: from.toISOString(), to: to.toISOString() },
          today: todayYmd,
          currentMonth: currentMonthPeriod,
          branches: [],
        };
      }
      branchFilter._id = shiftBranchId;
    }

    const branches = await this.branchModel
      .find(branchFilter)
      .select('name')
      .sort({ name: 1 })
      .lean();

    if (branches.length === 0) {
      return {
        range: { from: from.toISOString(), to: to.toISOString() },
        today: todayYmd,
        currentMonth: currentMonthPeriod,
        branches: [],
      };
    }

    const branchIds = branches.map((b: any) => b._id);

    // Apply the shift filter (when set) to every student / attendance /
    // payment query — staff and shift counts stay branch-level.
    const shiftMatch: Record<string, any> = shiftObjectId ? { shiftId: shiftObjectId } : {};

    const [
      totalByBranch,
      activeByBranch,
      pendingByBranch,
      lateByBranch,
      firedByBranch,
      newByBranch,
      changesByBranch,
      todayAbsentByBranch,
      staffByBranch,
      shiftsByBranch,
      expectedByBranch,
      collectedByBranch,
    ] = await Promise.all([
      this.studentModel.aggregate([
        { $match: { branchId: { $in: branchIds }, ...shiftMatch } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
      ]),
      this.studentModel.aggregate([
        { $match: { branchId: { $in: branchIds }, status: StudentStatus.ACTIVE, ...shiftMatch } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
      ]),
      this.studentModel.aggregate([
        { $match: { branchId: { $in: branchIds }, status: StudentStatus.PENDING, ...shiftMatch } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
      ]),
      this.studentModel.aggregate([
        { $match: { branchId: { $in: branchIds }, status: StudentStatus.LATE, ...shiftMatch } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
      ]),
      // "Fired" is a hard flag on the student (separate from status).
      this.studentModel.aggregate([
        { $match: { branchId: { $in: branchIds }, fired: true, ...shiftMatch } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
      ]),
      this.studentModel.aggregate([
        {
          $match: {
            branchId: { $in: branchIds },
            createdAt: { $gte: from, $lte: to },
            ...shiftMatch,
          },
        },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
      ]),
      // "Changes" = students whose updatedAt fell in the range (proxy for
      // edits/approvals/pendingChange activity; cheap and branch-attributable).
      this.studentModel.aggregate([
        {
          $match: {
            branchId: { $in: branchIds },
            updatedAt: { $gte: from, $lte: to },
            ...shiftMatch,
            // Exclude pure-creation churn: createdAt outside range OR not equal
            // to updatedAt (i.e. there was a real edit after creation).
            $expr: { $ne: ['$createdAt', '$updatedAt'] },
          },
        },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
      ]),
      // Today's absences — join attendance.date == today, then map to branch
      // through the student. Shift filter applies through the joined student.
      this.attendanceModel.aggregate([
        { $match: { date: todayYmd } },
        {
          $lookup: {
            from: 'students',
            localField: 'studentId',
            foreignField: '_id',
            as: 'student',
          },
        },
        { $unwind: '$student' },
        {
          $match: {
            'student.branchId': { $in: branchIds },
            ...(shiftObjectId ? { 'student.shiftId': shiftObjectId } : {}),
          },
        },
        { $group: { _id: '$student.branchId', count: { $sum: 1 } } },
      ]),
      // Staff per branch — branch-level metadata, NOT scoped by shift.
      this.userModel.aggregate([
        { $match: { branchIds: { $in: branchIds } } },
        { $unwind: '$branchIds' },
        { $match: { branchIds: { $in: branchIds } } },
        { $group: { _id: '$branchIds', count: { $sum: 1 } } },
      ]),
      // Shift count per branch — collapses to 1 when a shift filter is set.
      this.shiftModel.aggregate([
        { $match: { branchId: { $in: branchIds }, ...(shiftObjectId ? { _id: shiftObjectId } : {}) } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
      ]),
      // Expected this month = sum of shift.subscriptionFee for billable
      // students (ACTIVE | LATE) in each branch.
      this.studentModel.aggregate([
        {
          $match: {
            branchId: { $in: branchIds },
            status: { $in: [StudentStatus.ACTIVE, StudentStatus.LATE] },
            ...shiftMatch,
          },
        },
        { $lookup: { from: 'shifts', localField: 'shiftId', foreignField: '_id', as: 'shift' } },
        {
          $project: {
            branchId: 1,
            fee: { $arrayElemAt: ['$shift.subscriptionFee', 0] },
          },
        },
        { $group: { _id: '$branchId', total: { $sum: '$fee' } } },
      ]),
      // Collected this month — group payments by the student's branch.
      this.paymentModel.aggregate([
        { $match: { type: PaymentType.SUBSCRIPTION, period: currentMonthPeriod } },
        {
          $lookup: {
            from: 'students',
            localField: 'studentId',
            foreignField: '_id',
            as: 'student',
          },
        },
        { $unwind: '$student' },
        {
          $match: {
            'student.branchId': { $in: branchIds },
            ...(shiftObjectId ? { 'student.shiftId': shiftObjectId } : {}),
          },
        },
        { $group: { _id: '$student.branchId', total: { $sum: '$amount' } } },
      ]),
    ]);

    const toMap = (rows: any[], field = 'count') =>
      new Map<string, number>(rows.map((r: any) => [String(r._id), r[field] as number]));

    const totalMap = toMap(totalByBranch);
    const activeMap = toMap(activeByBranch);
    const pendingMap = toMap(pendingByBranch);
    const lateMap = toMap(lateByBranch);
    const firedMap = toMap(firedByBranch);
    const newMap = toMap(newByBranch);
    const changesMap = toMap(changesByBranch);
    const todayAbsentMap = toMap(todayAbsentByBranch);
    const staffMap = toMap(staffByBranch);
    const shiftsMap = toMap(shiftsByBranch);
    const expectedMap = toMap(expectedByBranch, 'total');
    const collectedMap = toMap(collectedByBranch, 'total');

    const rows = branches.map((b: any) => {
      const id = String(b._id);
      const expected = expectedMap.get(id) ?? 0;
      const collected = collectedMap.get(id) ?? 0;
      return {
        branchId: id,
        branchName: b.name,
        totalStudents: totalMap.get(id) ?? 0,
        activeStudents: activeMap.get(id) ?? 0,
        pendingStudents: pendingMap.get(id) ?? 0,
        lateStudents: lateMap.get(id) ?? 0,
        firedStudents: firedMap.get(id) ?? 0,
        newStudentsInRange: newMap.get(id) ?? 0,
        changesInRange: changesMap.get(id) ?? 0,
        todayAbsent: todayAbsentMap.get(id) ?? 0,
        staffCount: staffMap.get(id) ?? 0,
        shiftCount: shiftsMap.get(id) ?? 0,
        thisMonthExpected: expected,
        thisMonthCollected: collected,
        thisMonthUncollected: Math.max(0, expected - collected),
      };
    });

    return {
      range: { from: from.toISOString(), to: to.toISOString() },
      today: todayYmd,
      currentMonth: currentMonthPeriod,
      branches: rows,
    };
  }

  // -------------------------------------------------------------------------
  // STAFF — list with lastLogin/lastActive + per-staff + per-day action counts
  // -------------------------------------------------------------------------
  async staffReport(query: ReportRangeQuery) {
    const { from, to } = resolveRange(query);

    const users = await this.userModel
      .find()
      .populate('roleId', 'name')
      .select('name username email isActive lastLoginAt lastActiveAt roleId createdAt')
      .sort({ lastActiveAt: -1, name: 1 })
      .lean();

    // Group action counts by actor in the range.
    const perActorAgg = await this.activityLogModel.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: '$actorId', actions: { $sum: 1 } } },
    ]);
    const actionsByActor = new Map<string, number>(
      perActorAgg.map((r: any) => [String(r._id), r.actions as number]),
    );

    // Actions per day in the range (for the line/bar chart in the UI).
    const perDayAgg = await this.activityLogModel.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          actions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 as 1 } },
    ]);

    // Most-used action labels in the range (the audit `action` is the
    // permission code like CREATE.STUDENT — useful raw).
    const topActionsAgg = await this.activityLogModel.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 as -1 } },
      { $limit: 10 },
    ]);

    const totals = {
      users: users.length,
      active: users.filter((u: any) => u.isActive).length,
      inactive: users.filter((u: any) => !u.isActive).length,
      totalActionsInRange: perActorAgg.reduce(
        (sum: number, r: any) => sum + Number(r.actions ?? 0),
        0,
      ),
    };

    return {
      range: { from: from.toISOString(), to: to.toISOString() },
      totals,
      staff: users.map((u: any) => ({
        _id: String(u._id),
        name: u.name,
        username: u.username,
        email: u.email ?? null,
        isActive: !!u.isActive,
        roleName: u.roleId?.name ?? null,
        lastLoginAt: u.lastLoginAt ?? null,
        lastActiveAt: u.lastActiveAt ?? null,
        createdAt: u.createdAt,
        actionsInRange: actionsByActor.get(String(u._id)) ?? 0,
      })),
      perDay: perDayAgg.map((r: any) => ({
        date: r._id as string,
        actions: r.actions as number,
      })),
      topActions: topActionsAgg.map((r: any) => ({
        action: r._id as string,
        count: r.count as number,
      })),
    };
  }

  // -------------------------------------------------------------------------
  // FINANCE — collected today / range / all-time + expected vs collected
  // -------------------------------------------------------------------------
  async financeReport(query: ReportRangeQuery) {
    const { from, to } = resolveRange(query);
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000 - 1);

    const currentMonthPeriod = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    const [
      todayAgg,
      rangeAgg,
      allTimeAgg,
      byTypeAgg,
      currentMonthPaidAgg,
      billableCount,
      currentMonthFeesAgg,
      recentPayments,
    ] = await Promise.all([
      // Today's collections (total + count).
      this.paymentModel.aggregate([
        { $match: { collectedAt: { $gte: startOfToday, $lte: endOfToday } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      // In selected range.
      this.paymentModel.aggregate([
        { $match: { collectedAt: { $gte: from, $lte: to } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      // All time.
      this.paymentModel.aggregate([
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      // Breakdown by type (subscription vs registration) over all time.
      this.paymentModel.aggregate([
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      // Current-month subscription payments — collected total for arrears calc.
      this.paymentModel.aggregate([
        {
          $match: {
            type: PaymentType.SUBSCRIPTION,
            period: currentMonthPeriod,
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      // Billable student count (sum of expected subscription fees).
      this.studentModel.countDocuments({
        status: { $in: [StudentStatus.ACTIVE, StudentStatus.LATE] },
      }),
      // Expected = sum of shift.subscriptionFee for every billable student.
      this.studentModel.aggregate([
        { $match: { status: { $in: [StudentStatus.ACTIVE, StudentStatus.LATE] } } },
        { $lookup: { from: 'shifts', localField: 'shiftId', foreignField: '_id', as: 'shift' } },
        { $project: { fee: { $arrayElemAt: ['$shift.subscriptionFee', 0] } } },
        { $group: { _id: null, total: { $sum: '$fee' } } },
      ]),
      // 10 most recent payments for a recent-activity panel.
      this.paymentModel
        .find()
        .populate('studentId', 'name')
        .populate('collectedBy', 'name username')
        .sort({ collectedAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const expected: number = currentMonthFeesAgg[0]?.total ?? 0;
    const currentMonthPaid: number = currentMonthPaidAgg[0]?.total ?? 0;
    const currentMonthPaidCount: number = currentMonthPaidAgg[0]?.count ?? 0;
    const uncollectedThisMonth = Math.max(0, expected - currentMonthPaid);

    return {
      range: { from: from.toISOString(), to: to.toISOString() },
      today: {
        total: todayAgg[0]?.total ?? 0,
        count: todayAgg[0]?.count ?? 0,
      },
      inRange: {
        total: rangeAgg[0]?.total ?? 0,
        count: rangeAgg[0]?.count ?? 0,
      },
      allTime: {
        total: allTimeAgg[0]?.total ?? 0,
        count: allTimeAgg[0]?.count ?? 0,
      },
      byType: byTypeAgg.map((row: any) => ({
        type: String(row._id ?? ''),
        total: row.total as number,
        count: row.count as number,
      })),
      currentMonth: {
        period: currentMonthPeriod,
        billableStudents: billableCount,
        expected,
        collected: currentMonthPaid,
        collectedCount: currentMonthPaidCount,
        uncollected: uncollectedThisMonth,
        unpaidStudents: Math.max(0, billableCount - currentMonthPaidCount),
      },
      recent: recentPayments.map((p: any) => ({
        _id: String(p._id),
        studentName: p.studentId?.name ?? '—',
        type: p.type,
        period: p.period ?? null,
        amount: p.amount,
        method: p.method,
        collectedBy: p.collectedBy?.name ?? null,
        collectedAt: p.collectedAt,
      })),
    };
  }
}

// ---------------------------------------------------------------------------

/** Parse the optional range query into Date bounds (inclusive). Defaults to
 *  the trailing DEFAULT_RANGE_DAYS so any unspecified query is still useful. */
function resolveRange(query: ReportRangeQuery): { from: Date; to: Date } {
  const to = query.to ? endOfDay(query.to) : endOfDay(toDateOnly(new Date()));
  const from = query.from
    ? startOfDay(query.from)
    : startOfDay(toDateOnly(new Date(Date.now() - DEFAULT_RANGE_DAYS * 24 * 60 * 60 * 1000)));
  return { from, to };
}

function toDateOnly(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfDay(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function endOfDay(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999);
}

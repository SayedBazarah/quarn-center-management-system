import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Student } from '../../models/student.schema';
import { User } from '../../models/user.schema';
import { Role } from '../../models/role.schema';
import { Branch } from '../../models/branch.schema';
import { Payment } from '../../models/payment.schema';
import { Enrollment } from '../../models/enrollment.schema';
import { ActivityLog } from '../../models/activity-log.schema';
import { EnrollmentStatus, PaymentType, StudentStatus } from '../../shared/enums';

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
    @InjectModel(ActivityLog.name) private readonly activityLogModel: Model<ActivityLog>,
  ) {}

  // -------------------------------------------------------------------------
  // STUDENTS — totals, per-branch, per-status, new in range, re-reviewed
  // -------------------------------------------------------------------------
  async studentsReport(query: ReportRangeQuery) {
    const { from, to } = resolveRange(query);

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
      this.studentModel.countDocuments({}),
      this.studentModel.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.studentModel.aggregate([
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
        { $lookup: { from: 'branches', localField: '_id', foreignField: '_id', as: 'branch' } },
        { $project: { branchId: '$_id', count: 1, name: { $arrayElemAt: ['$branch.name', 0] } } },
        { $sort: { count: -1 as -1 } },
      ]),
      this.studentModel.countDocuments({
        createdAt: { $gte: from, $lte: to },
      }),
      // Re-reviewed = the audit log has at least one REVIEW.STUDENT action in
      // the range. Falls back to 0 if no logs exist yet.
      this.activityLogModel.countDocuments({
        action: 'REVIEW.STUDENT',
        createdAt: { $gte: from, $lte: to },
      }),
      // --- Enrollment stats -------------------------------------------------
      this.enrollmentModel.countDocuments({}),
      this.enrollmentModel.countDocuments({ status: EnrollmentStatus.PENDING }),
      this.enrollmentModel.countDocuments({
        createdAt: { $gte: from, $lte: to },
      }),
      // "Updates" = explicit edits applied via PATCH, captured by the audit
      // log under UPDATE.ENROLLMENT (works for approver direct edits AND
      // non-approver pendingChange stages — both routes carry the same perm).
      this.activityLogModel.countDocuments({
        action: 'UPDATE.ENROLLMENT',
        createdAt: { $gte: from, $lte: to },
      }),
      // --- Late students breakdown -----------------------------------------
      this.studentModel.aggregate([
        { $match: { status: StudentStatus.LATE } },
        { $group: { _id: '$branchId', count: { $sum: 1 } } },
        { $lookup: { from: 'branches', localField: '_id', foreignField: '_id', as: 'branch' } },
        { $project: { branchId: '$_id', count: 1, name: { $arrayElemAt: ['$branch.name', 0] } } },
        { $sort: { count: -1 as -1 } },
      ]),
      this.studentModel.aggregate([
        { $match: { status: StudentStatus.LATE } },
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

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Payment } from '../../models/payment.schema';
import { Student } from '../../models/student.schema';
import { Shift } from '../../models/shift.schema';
import { PaymentType, StudentStatus } from '../../shared/enums';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '../../core/errors/app.exception';
import { AuthUser } from '../../shared/types';
import {
  CollectSubscriptionDto,
  CollectRegistrationDto,
  PaymentQuery,
  RegistrationStatusQuery,
  StudentBillsQuery,
  SubscriptionStatusQuery,
} from './payments.dto';

// Students who owe a monthly subscription (and so appear on the accountant's list).
const BILLABLE_STATUSES: StudentStatus[] = [StudentStatus.ACTIVE, StudentStatus.LATE];

// ---------------------------------------------------------------------------
// Period helpers — periods are "YYYY-MM" strings, sortable lexicographically.
// Bills are DERIVED from a student's acceptedAt → current month; no extra
// collection. A bill is "paid" iff a Payment record exists for that period.
// ---------------------------------------------------------------------------

function periodFromDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function parsePeriod(p: string): { year: number; month: number } {
  const [y, m] = p.split('-').map(Number);
  return { year: y, month: m };
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function nextPeriod(p: string): string {
  const { year, month } = parsePeriod(p);
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
}

function prevPeriod(p: string): string {
  const { year, month } = parsePeriod(p);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
}

function periodsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  let cursor = from;
  while (cursor <= to) {
    out.push(cursor);
    cursor = nextPeriod(cursor);
  }
  return out;
}

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Payment.name) private readonly paymentModel: Model<Payment>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Shift.name) private readonly shiftModel: Model<Shift>,
  ) {}

  /** The current month as a "YYYY-MM" period. */
  private currentPeriod(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  /** Raw payment records (newest first). Used for a student's payment history. */
  async findAll(query: PaymentQuery) {
    const filter: FilterQuery<Payment> = {};
    if (query.studentId) filter.studentId = query.studentId;
    if (query.branchId) filter.branchId = query.branchId;
    if (query.period) filter.period = query.period;
    if (query.type) filter.type = query.type;

    return this.paymentModel
      .find(filter)
      .populate('studentId', 'name phone')
      .populate('branchId', 'name')
      .populate('shiftId', 'name subscriptionFee')
      .populate('collectedBy', 'name username')
      .sort({ collectedAt: -1 })
      .lean();
  }

  /**
   * Collection status for a month: one row per billable (active/late) student
   * with their shift fee and the subscription payment for that month (if any),
   * plus a summary of paid/unpaid counts and collected/expected totals.
   */
  async subscriptionStatus(query: SubscriptionStatusQuery) {
    const period = query.period ?? this.currentPeriod();

    const studentFilter: FilterQuery<Student> = { status: { $in: BILLABLE_STATUSES } };
    if (query.branchId) studentFilter.branchId = query.branchId;
    if (query.shiftId) studentFilter.shiftId = query.shiftId;

    const students = await this.studentModel
      .find(studentFilter)
      .populate('branchId', 'name')
      .populate('shiftId', 'name subscriptionFee')
      .sort({ name: 1 })
      .lean();

    const studentIds = students.map((s) => s._id);

    const payments = await this.paymentModel
      .find({
        type: PaymentType.SUBSCRIPTION,
        period,
        studentId: { $in: studentIds },
      })
      .populate('collectedBy', 'name username')
      .lean();

    const byStudent = new Map<string, (typeof payments)[number]>();
    payments.forEach((p) => byStudent.set(String(p.studentId), p));

    // Past-month payments (period < selected) — used to compute the arrears
    // count per student so the accountant can spot students who skipped older
    // months. Single query, grouped client-side.
    const pastPayments = await this.paymentModel
      .find({
        type: PaymentType.SUBSCRIPTION,
        studentId: { $in: studentIds },
        period: { $lt: period },
      })
      .select('studentId period')
      .lean();
    const paidPastByStudent = new Map<string, Set<string>>();
    pastPayments.forEach((p) => {
      const key = String(p.studentId);
      if (!paidPastByStudent.has(key)) paidPastByStudent.set(key, new Set());
      paidPastByStudent.get(key)!.add(String(p.period));
    });

    let paidCount = 0;
    let collected = 0;
    let expected = 0;

    const rows = students.map((student) => {
      const shift = student.shiftId as unknown as { subscriptionFee?: number } | null;
      const fee = shift?.subscriptionFee ?? 0;
      const payment = byStudent.get(String(student._id)) ?? null;
      const paid = !!payment;

      expected += fee;
      if (paid) {
        paidCount += 1;
        collected += payment?.amount ?? 0;
      }

      // How many billable months BEFORE the selected period are unpaid.
      // A bill exists for every month from the student's acceptedAt month up
      // to the selected period; subtract the past months where a payment
      // record exists.
      const startedAt = (student.acceptedAt as Date | null | undefined) ?? null;
      let unpaidPastMonths = 0;
      if (startedAt) {
        const firstP = periodFromDate(new Date(startedAt));
        if (firstP < period) {
          const pastMonths = periodsBetween(firstP, prevPeriod(period));
          const paidSet = paidPastByStudent.get(String(student._id)) ?? new Set<string>();
          unpaidPastMonths = pastMonths.filter((p) => !paidSet.has(p)).length;
        }
      }

      return {
        student: {
          _id: student._id,
          name: student.name,
          phone: student.phone,
          avatar: student.avatar,
          status: student.status,
          branchId: student.branchId,
          shiftId: student.shiftId,
        },
        fee,
        paid,
        amount: payment?.amount ?? fee,
        payment,
        unpaidPastMonths,
      };
    });

    return {
      period,
      summary: {
        students: students.length,
        paid: paidCount,
        unpaid: students.length - paidCount,
        collected,
        expected,
      },
      rows,
    };
  }

  /**
   * Subscription bills for a single student — derived, not stored. One entry
   * per month from the student's acceptedAt month up to the current month;
   * each entry is `paid` iff a matching SUBSCRIPTION Payment record exists.
   *
   * The first month is prorated by days enrolled (acceptedDay → end of month)
   * so the suggested `expectedAmount` reflects only the days the student was
   * actually in the center. The accountant can still override the amount at
   * collection time.
   *
   * Returns an empty bill list for a student who isn't accepted yet
   * (acceptedAt is null) — no bills exist until the student is in the center.
   */
  async getStudentBills(query: StudentBillsQuery) {
    const student = await this.studentModel
      .findById(query.studentId)
      .populate('branchId', 'name')
      .populate('shiftId', 'name subscriptionFee')
      .lean();
    if (!student) throw new NotFoundException('Student not found');

    const startedAt = (student.acceptedAt as Date | null | undefined) ?? null;
    if (!startedAt) {
      return { bills: [], firstBillablePeriod: null as string | null };
    }

    const shift = student.shiftId as unknown as { subscriptionFee?: number } | null;
    const fee = shift?.subscriptionFee ?? 0;

    const firstPeriod = periodFromDate(new Date(startedAt));
    const lastPeriod = this.currentPeriod();
    const periods = firstPeriod <= lastPeriod ? periodsBetween(firstPeriod, lastPeriod) : [];

    const payments = await this.paymentModel
      .find({
        studentId: query.studentId,
        type: PaymentType.SUBSCRIPTION,
        period: { $in: periods },
      })
      .populate('collectedBy', 'name username')
      .lean();
    const byPeriod = new Map<string, (typeof payments)[number]>();
    payments.forEach((p) => byPeriod.set(String(p.period), p));

    const acceptedDay = new Date(startedAt).getDate();

    const subscriptionBills = periods.map((period) => {
      const { year, month } = parsePeriod(period);
      const total = daysInMonth(year, month);
      const isFirstMonth = period === firstPeriod;
      const chargedDays = isFirstMonth ? total - acceptedDay + 1 : total;
      const proRated = isFirstMonth && chargedDays < total;
      const expectedAmount = proRated
        ? Math.round((chargedDays / total) * fee)
        : fee;
      const payment = byPeriod.get(period) ?? null;
      return {
        type: 'SUBSCRIPTION' as const,
        period,
        daysInMonth: total,
        chargedDays,
        isFirstMonth,
        proRated,
        fee,
        expectedAmount,
        paid: !!payment,
        payment,
      };
    });

    // Newest first so the current month / outstanding subscription bills sit
    // at the top.
    subscriptionBills.reverse();

    // Registration is a one-time fee paid at entry. Append it after the
    // subscription list so it sits at the bottom (oldest) of the newest-first
    // list. Empty case: shifts without a registrationFee still get an entry
    // (fee=0, paid=true if a 0-amount Payment exists, otherwise unpaid) so
    // the UI can render a consistent row.
    const regFee = (student.shiftId as unknown as { registrationFee?: number } | null)
      ?.registrationFee ?? 0;
    const regPayment = await this.paymentModel
      .findOne({ studentId: query.studentId, type: PaymentType.REGISTRATION })
      .populate('collectedBy', 'name username')
      .lean();

    const registrationBill = {
      type: 'REGISTRATION' as const,
      fee: regFee,
      expectedAmount: regPayment?.amount ?? regFee,
      paid: !!regPayment,
      payment: regPayment,
    };

    return {
      bills: [...subscriptionBills, registrationBill],
      firstBillablePeriod: firstPeriod,
    };
  }

  /** Record a manually-collected monthly subscription for a student. */
  async collect(dto: CollectSubscriptionDto, actor: AuthUser) {
    const student = await this.studentModel
      .findById(dto.studentId)
      .select('branchId shiftId status name')
      .lean();
    if (!student) throw new NotFoundException('Student not found');

    if (!BILLABLE_STATUSES.includes(student.status)) {
      throw new BadRequestException(
        'Only active students have a monthly subscription to collect.',
      );
    }

    const shift = student.shiftId
      ? await this.shiftModel.findById(student.shiftId).select('subscriptionFee').lean()
      : null;
    const amount = dto.amount ?? shift?.subscriptionFee ?? 0;

    const already = await this.paymentModel.exists({
      studentId: dto.studentId,
      type: PaymentType.SUBSCRIPTION,
      period: dto.period,
    });
    if (already) {
      throw new ConflictException(
        `${student.name}'s subscription for ${dto.period} has already been collected.`,
      );
    }

    const created = await this.paymentModel.create({
      studentId: dto.studentId,
      branchId: student.branchId,
      shiftId: student.shiftId ?? null,
      type: PaymentType.SUBSCRIPTION,
      period: dto.period,
      amount,
      method: dto.method,
      note: dto.note,
      collectedBy: actor.id,
      collectedAt: new Date(),
      createdBy: actor.id,
    });

    return this.findOne(String(created._id));
  }

  async findOne(id: string) {
    const payment = await this.paymentModel
      .findById(id)
      .populate('studentId', 'name phone')
      .populate('branchId', 'name')
      .populate('shiftId', 'name subscriptionFee')
      .populate('collectedBy', 'name username')
      .lean();
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  /**
   * Registration-fee status: one row per billable student with the registration
   * payment (if any), plus paid/unpaid + collected/expected totals. Mirrors
   * subscriptionStatus but is not month-bound — registration is collected once
   * per student.
   */
  async registrationStatus(query: RegistrationStatusQuery) {
    const studentFilter: FilterQuery<Student> = { status: { $in: BILLABLE_STATUSES } };
    if (query.branchId) studentFilter.branchId = query.branchId;
    if (query.shiftId) studentFilter.shiftId = query.shiftId;

    const students = await this.studentModel
      .find(studentFilter)
      .populate('branchId', 'name')
      .populate('shiftId', 'name registrationFee')
      .sort({ name: 1 })
      .lean();

    const payments = await this.paymentModel
      .find({
        type: PaymentType.REGISTRATION,
        studentId: { $in: students.map((s) => s._id) },
      })
      .populate('collectedBy', 'name username')
      .lean();

    const byStudent = new Map<string, (typeof payments)[number]>();
    payments.forEach((p) => byStudent.set(String(p.studentId), p));

    let paidCount = 0;
    let collected = 0;
    let expected = 0;

    const rows = students.map((student) => {
      const shift = student.shiftId as unknown as { registrationFee?: number } | null;
      const fee = shift?.registrationFee ?? 0;
      const payment = byStudent.get(String(student._id)) ?? null;
      const paid = !!payment;

      expected += fee;
      if (paid) {
        paidCount += 1;
        collected += payment?.amount ?? 0;
      }

      return {
        student: {
          _id: student._id,
          name: student.name,
          phone: student.phone,
          avatar: student.avatar,
          status: student.status,
          branchId: student.branchId,
          shiftId: student.shiftId,
        },
        fee,
        paid,
        amount: payment?.amount ?? fee,
        payment,
      };
    });

    return {
      summary: {
        students: students.length,
        paid: paidCount,
        unpaid: students.length - paidCount,
        collected,
        expected,
      },
      rows,
    };
  }

  /** Record the one-time registration fee for a student. */
  async collectRegistration(dto: CollectRegistrationDto, actor: AuthUser) {
    const student = await this.studentModel
      .findById(dto.studentId)
      .select('branchId shiftId status name registrationFeePaid');
    if (!student) throw new NotFoundException('Student not found');

    if (!BILLABLE_STATUSES.includes(student.status)) {
      throw new BadRequestException(
        'Only active students have a registration fee to collect.',
      );
    }

    // Source of truth for "already collected" is the Payment record, NOT the
    // student.registrationFeePaid flag. The demo seeder sets the flag on
    // ACTIVE/GRADUATED students without creating a matching Payment, which
    // would cause a false CONFLICT here while the registration tab (which
    // reads Payment records) still shows the student as Unpaid. The flag is
    // kept in sync below as a denormalized cache for the student Info card.
    const already = await this.paymentModel.exists({
      studentId: dto.studentId,
      type: PaymentType.REGISTRATION,
    });
    if (already) {
      throw new ConflictException(
        `${student.name}'s registration fee has already been collected.`,
      );
    }

    const shift = student.shiftId
      ? await this.shiftModel.findById(student.shiftId).select('registrationFee').lean()
      : null;
    const amount = dto.amount ?? shift?.registrationFee ?? 0;

    const created = await this.paymentModel.create({
      studentId: dto.studentId,
      branchId: student.branchId,
      shiftId: student.shiftId ?? null,
      type: PaymentType.REGISTRATION,
      // No `period` — registration is one-time per student.
      amount,
      method: dto.method,
      note: dto.note,
      collectedBy: actor.id,
      collectedAt: new Date(),
      createdBy: actor.id,
    });

    // Flip the one-time flag so re-collection attempts are rejected and the
    // rest of the app (info card etc.) shows "Paid".
    student.registrationFeePaid = true;
    await student.save();

    return this.findOne(String(created._id));
  }

  /**
   * Undo a wrongly-recorded payment (e.g. collected for the wrong month).
   * Restricted to the super-admin (Owner) only — Accountants/Admins can
   * collect but not delete, so an erroneous collection requires an Owner.
   * If the deleted payment is a REGISTRATION, also flip the student's
   * `registrationFeePaid` flag back so the registration tab shows them
   * as unpaid again and re-collection becomes possible.
   */
  async remove(id: string, actor: AuthUser) {
    if (!actor.isSuperAdmin) {
      throw new ForbiddenException('Only the super-admin can undo a payment');
    }
    const res = await this.paymentModel.findByIdAndDelete(id).lean();
    if (!res) throw new NotFoundException('Payment not found');

    if ((res as any).type === PaymentType.REGISTRATION) {
      await this.studentModel.updateOne(
        { _id: (res as any).studentId },
        { $set: { registrationFeePaid: false } },
      );
    }
    return { message: 'Payment removed successfully' };
  }
}

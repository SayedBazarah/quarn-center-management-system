// ----------------------------------------------------------------------
// Payment domain types — manually-collected fees. The monthly subscription is
// the primary case (one record per student per "YYYY-MM" period). Mirrors the
// populated shape returned by `GET /api/payments`.
// ----------------------------------------------------------------------

export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER' | 'OTHER';

export type PaymentType = 'SUBSCRIPTION' | 'REGISTRATION';

export type IPaymentNamedRef = { _id: string; name: string };

export type IPaymentCollector = { _id: string; name: string; username?: string };

export type IPaymentStudentRef = { _id: string; name: string; phone?: string };

export type IPaymentItem = {
  id: string;
  _id: string;
  studentId: IPaymentStudentRef | string;
  branchId?: IPaymentNamedRef | null;
  shiftId?: (IPaymentNamedRef & { subscriptionFee?: number }) | null;
  type: PaymentType;
  period?: string | null;
  amount: number;
  method: PaymentMethod;
  note?: string;
  collectedBy?: IPaymentCollector | null;
  collectedAt: string;
  createdAt: string;
  updatedAt: string;
};

/** A student in a subscription-status row (lightweight, from the status endpoint). */
export type ISubscriptionStudent = {
  _id: string;
  name: string;
  phone?: string;
  avatar?: string;
  status?: string;
  branchId?: IPaymentNamedRef | null;
  shiftId?: (IPaymentNamedRef & { subscriptionFee?: number }) | null;
};

/** One billable student's payment standing for the selected month. */
export type ISubscriptionRow = {
  student: ISubscriptionStudent;
  /** The student's shift subscription fee (the expected amount). */
  fee: number;
  paid: boolean;
  /** The collected amount when paid, otherwise the expected fee. */
  amount: number;
  payment: IPaymentItem | null;
  /**
   * Count of past months (before the selected period) where the student has
   * no Payment record — i.e. arrears. The Subscriptions table surfaces this
   * as a "+N unpaid" warning so the accountant can spot back-due students.
   */
  unpaidPastMonths?: number;
};

export type ISubscriptionSummary = {
  students: number;
  paid: number;
  unpaid: number;
  collected: number;
  expected: number;
};

/** Response of `GET /api/payments/subscriptions/status`. */
export type ISubscriptionStatus = {
  period: string;
  summary: ISubscriptionSummary;
  rows: ISubscriptionRow[];
};

/** Payload for `POST /api/payments` (collect a monthly subscription). */
export type ICollectSubscriptionInput = {
  studentId: string;
  period: string;
  amount?: number;
  method?: PaymentMethod;
  note?: string;
};

// ----------------------------------------------------------------------
// Registration fee — paid once per student. Same row shape as a subscription
// row (since the rendering logic + summary tiles are identical) — the only
// difference is no `period` dimension.
// ----------------------------------------------------------------------

export type IRegistrationRow = ISubscriptionRow;
export type IRegistrationSummary = ISubscriptionSummary;

export type IRegistrationStatus = {
  summary: IRegistrationSummary;
  rows: IRegistrationRow[];
};

export type ICollectRegistrationInput = {
  studentId: string;
  amount?: number;
  method?: PaymentMethod;
  note?: string;
};

// ----------------------------------------------------------------------
// Derived bills — one per month from acceptedAt → current. A bill is `paid`
// iff a matching SUBSCRIPTION payment record exists. The first month may be
// pro-rated by days enrolled so the accountant sees how much of the month
// the student actually attended.
// ----------------------------------------------------------------------

/** A recurring monthly subscription bill. */
export type ISubscriptionBill = {
  type: 'SUBSCRIPTION';
  /** YYYY-MM */
  period: string;
  daysInMonth: number;
  /** Days the student was enrolled in this month. Equal to daysInMonth for
   * all months except (optionally) the first. */
  chargedDays: number;
  isFirstMonth: boolean;
  /** True when `chargedDays < daysInMonth` — only happens on the first month
   * if the student was accepted mid-month. */
  proRated: boolean;
  /** Full month's shift subscriptionFee (unchanged regardless of proration). */
  fee: number;
  /** Suggested amount to collect — pro-rated for partial first months,
   * otherwise equals `fee`. The accountant can override at collection time. */
  expectedAmount: number;
  paid: boolean;
  payment: IPaymentItem | null;
};

/** The one-time registration fee, presented alongside the subscription bills
 * so the accountant can collect it from the same Payments tab. No period
 * (it's not month-bound) and no proration. */
export type IRegistrationBill = {
  type: 'REGISTRATION';
  fee: number;
  expectedAmount: number;
  paid: boolean;
  payment: IPaymentItem | null;
};

export type IBillItem = ISubscriptionBill | IRegistrationBill;

export type IStudentBills = {
  bills: IBillItem[];
  /** First billable YYYY-MM for the student (from acceptedAt). null when the
   * student isn't accepted yet. */
  firstBillablePeriod: string | null;
};

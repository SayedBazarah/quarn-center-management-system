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

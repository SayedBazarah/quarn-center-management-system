import type {
  IPaymentItem,
  IStudentBills,
  ISubscriptionStatus,
  IRegistrationStatus,
  ICollectSubscriptionInput,
  ICollectRegistrationInput,
} from 'src/types/payment';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Dependency-free axios hooks (no SWR). Mirrors src/actions/enrollment.ts.
// ----------------------------------------------------------------------

const withId = (doc: any): IPaymentItem => ({ ...doc, id: doc._id });

// ----------------------------------------------------------------------

/**
 * Subscription collection status for a month: who has paid and who hasn't, with
 * summary totals. Powers the accountant's Subscriptions page. Omitting `period`
 * lets the API default to the current month.
 */
export function useGetSubscriptionStatus(params: {
  period?: string;
  branchId?: string;
  shiftId?: string;
}) {
  const { period, branchId, shiftId } = params;
  const [status, setStatus] = useState<ISubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: Record<string, string> = {};
      if (period) query.period = period;
      if (branchId && branchId !== 'all') query.branchId = branchId;
      if (shiftId && shiftId !== 'all') query.shiftId = shiftId;
      const res = await axios.get<ISubscriptionStatus>(`${endpoints.payments}/subscriptions/status`, {
        params: query,
      });
      setStatus(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load subscription status');
    } finally {
      setLoading(false);
    }
  }, [period, branchId, shiftId]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  return { status, loading, error, refetch: fetchStatus };
}

// ----------------------------------------------------------------------

/** A student's payment history (newest first). `GET /api/payments?studentId=`. */
export function useGetPaymentsByStudent(studentId?: string) {
  const [payments, setPayments] = useState<IPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPayments = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any[]>(endpoints.payments, { params: { studentId } });
      setPayments((res.data ?? []).map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  return { payments, loading, error, refetch: fetchPayments };
}

// ----------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------

/** Record a manually-collected monthly subscription. */
export async function collectSubscription(payload: ICollectSubscriptionInput) {
  const body: Record<string, unknown> = { studentId: payload.studentId, period: payload.period };
  if (payload.amount !== undefined && payload.amount !== null) body.amount = payload.amount;
  if (payload.method) body.method = payload.method;
  if (payload.note) body.note = payload.note;
  const res = await axios.post(endpoints.payments, body);
  return res.data;
}

/** Undo a wrongly-recorded payment. */
export async function deletePayment(paymentId: string) {
  await axios.delete(`${endpoints.payments}/${paymentId}`);
}

// ----------------------------------------------------------------------
// Registration fee — one-time per student. Mirrors the subscription pair
// above; the API has no `period` for registration.
// ----------------------------------------------------------------------

/**
 * Derived bill list for a student — one entry per month from acceptedAt →
 * current. Each entry says whether it's paid (with the payment) or unpaid
 * (with a suggested expectedAmount that's pro-rated for a partial first
 * month). Powers the student details Payments tab.
 */
export function useGetStudentBills(studentId?: string) {
  const [data, setData] = useState<IStudentBills>({ bills: [], firstBillablePeriod: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBills = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<IStudentBills>(`${endpoints.payments}/bills`, {
        params: { studentId },
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  return {
    bills: data.bills,
    firstBillablePeriod: data.firstBillablePeriod,
    loading,
    error,
    refetch: fetchBills,
  };
}

/** Drives the Registration tab on the Subscriptions page. */
export function useGetRegistrationStatus(params: { branchId?: string; shiftId?: string }) {
  const { branchId, shiftId } = params;
  const [status, setStatus] = useState<IRegistrationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: Record<string, string> = {};
      if (branchId && branchId !== 'all') query.branchId = branchId;
      if (shiftId && shiftId !== 'all') query.shiftId = shiftId;
      const res = await axios.get<IRegistrationStatus>(`${endpoints.payments}/registration/status`, {
        params: query,
      });
      setStatus(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load registration status');
    } finally {
      setLoading(false);
    }
  }, [branchId, shiftId]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  return { status, loading, error, refetch: fetchStatus };
}

/** Record the one-time registration fee for a student. */
export async function collectRegistration(payload: ICollectRegistrationInput) {
  const body: Record<string, unknown> = { studentId: payload.studentId };
  if (payload.amount !== undefined && payload.amount !== null) body.amount = payload.amount;
  if (payload.method) body.method = payload.method;
  if (payload.note) body.note = payload.note;
  const res = await axios.post(`${endpoints.payments}/registration`, body);
  return res.data;
}

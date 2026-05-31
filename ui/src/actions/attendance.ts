import type { IAttendanceItem, IAttendanceSummary } from 'src/types/attendance';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Dependency-free axios hooks (no SWR). Mirrors src/actions/payment.ts.
// ----------------------------------------------------------------------

/**
 * A student's absence records within a single month. Pass YYYY-MM (e.g.
 * "2026-05") — the hook turns it into [from, to] day bounds for the API.
 */
export function useGetStudentAttendance(studentId?: string, period?: string) {
  const [records, setRecords] = useState<IAttendanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    if (!studentId || !period) return;
    setLoading(true);
    setError(null);
    try {
      const [year, month] = period.split('-').map((n) => parseInt(n, 10));
      const lastDay = new Date(year, month, 0).getDate();
      const from = `${period}-01`;
      const to = `${period}-${String(lastDay).padStart(2, '0')}`;
      const res = await axios.get<IAttendanceItem[]>(endpoints.attendance, {
        params: { studentId, from, to },
      });
      setRecords(res.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, [studentId, period]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  return { records, loading, error, refetch: fetchRecords };
}

/** Totals for the year (optionally month) — drives the small summary at the top. */
export function useGetAttendanceSummary(
  studentId?: string,
  year?: number,
  month?: number,
) {
  const [summary, setSummary] = useState<IAttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = useCallback(async () => {
    if (!studentId || !year) return;
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = { studentId, year };
      if (month) params.month = month;
      const res = await axios.get<IAttendanceSummary>(`${endpoints.attendance}/summary`, {
        params,
      });
      setSummary(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load summary');
    } finally {
      setLoading(false);
    }
  }, [studentId, year, month]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  return { summary, loading, error, refetch: fetchSummary };
}

/**
 * Student ids marked absent today (visibility-scoped by the API). Powers the
 * students-list "Absent today" filter + count. Swallows errors → empty set.
 */
export function useGetAbsentToday() {
  const [absentIds, setAbsentIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const res = await axios.get<string[]>(`${endpoints.attendance}/absent-today`);
        if (active) setAbsentIds(new Set(res.data ?? []));
      } catch {
        if (active) setAbsentIds(new Set());
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return { absentIds, loading };
}

// ----------------------------------------------------------------------
// Mutations

/** Mark a student absent on a specific YYYY-MM-DD. Idempotent. */
export async function markAbsent(studentId: string, date: string, reason?: string) {
  const body: Record<string, string> = { studentId, date };
  if (reason) body.reason = reason;
  const res = await axios.post(endpoints.attendance, body);
  return res.data;
}

/** Undo a previously-marked absence — the day reverts to assumed present. */
export async function unmarkAbsent(studentId: string, date: string) {
  await axios.delete(endpoints.attendance, { data: { studentId, date } });
}

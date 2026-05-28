import type {
  IEnrollmentItem,
  IEnrollmentCreateInput,
  IEnrollmentUpdateInput,
} from 'src/types/enrollment';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Dependency-free axios hooks (no SWR). `GET /api/enrollments` returns a plain
// array (not paginated).
// ----------------------------------------------------------------------

const withId = (doc: any): IEnrollmentItem => ({ ...doc, id: doc._id, notes: doc.notes ?? [] });

export function useGetEnrollmentsByStudent(studentId?: string) {
  const [enrollments, setEnrollments] = useState<IEnrollmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEnrollments = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any[]>(endpoints.enrollments, { params: { studentId } });
      setEnrollments((res.data ?? []).map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load enrollments');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchEnrollments();
  }, [fetchEnrollments]);

  return { enrollments, loading, error, refetch: fetchEnrollments };
}

/**
 * All enrollments — used to power the student-list filters by admin/teacher
 * (admin & teacher live on the enrollment, not the student). Swallows errors so
 * a viewer without READ.ENROLLMENT just gets no admin/teacher filter options.
 */
export function useGetAllEnrollments() {
  const [enrollments, setEnrollments] = useState<IEnrollmentItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const res = await axios.get<any[]>(endpoints.enrollments);
        if (active) setEnrollments((res.data ?? []).map(withId));
      } catch {
        if (active) setEnrollments([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return { enrollments, loading };
}

/**
 * Enrollments awaiting approval (PENDING ones + staged admin/teacher changes),
 * branch-scoped to the current approver by the API. Powers the Approvals page.
 */
export function useGetPendingEnrollments() {
  const [enrollments, setEnrollments] = useState<IEnrollmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any[]>(`${endpoints.enrollments}/pending`);
      setEnrollments((res.data ?? []).map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pending enrollments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  return { enrollments, loading, error, refetch: fetchPending };
}

/** Enrollments where this user is the assigned admin OR teacher (merged, de-duped). */
export function useGetEnrollmentsByStaff(userId?: string) {
  const [enrollments, setEnrollments] = useState<IEnrollmentItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setEnrollments([]);
      return undefined;
    }
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const [asAdmin, asTeacher] = await Promise.all([
          axios.get<any[]>(endpoints.enrollments, { params: { adminId: userId } }),
          axios.get<any[]>(endpoints.enrollments, { params: { teacherId: userId } }),
        ]);
        if (!active) return;
        const byId = new Map<string, IEnrollmentItem>();
        [...(asAdmin.data ?? []), ...(asTeacher.data ?? [])].forEach((e) => byId.set(e._id, withId(e)));
        setEnrollments([...byId.values()]);
      } catch {
        if (active) setEnrollments([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  return { enrollments, loading };
}

// ----------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------

export async function createEnrollment(payload: IEnrollmentCreateInput) {
  const body: Record<string, unknown> = { studentId: payload.studentId, courseId: payload.courseId };
  if (payload.startDate) body.startDate = payload.startDate;
  if (payload.adminId) body.adminId = payload.adminId;
  if (payload.teacherId) body.teacherId = payload.teacherId;
  const res = await axios.post(endpoints.enrollments, body);
  return res.data;
}

export async function updateEnrollment(enrollmentId: string, payload: IEnrollmentUpdateInput) {
  const res = await axios.patch(`${endpoints.enrollments}/${enrollmentId}`, payload);
  return res.data;
}

export async function addEnrollmentNote(enrollmentId: string, text: string) {
  const res = await axios.post(`${endpoints.enrollments}/${enrollmentId}/notes`, { text });
  return res.data;
}

export async function deleteEnrollment(enrollmentId: string) {
  await axios.delete(`${endpoints.enrollments}/${enrollmentId}`);
}

/** Approve a pending enrollment, or apply a staged admin/teacher change. */
export async function acceptEnrollment(enrollmentId: string) {
  const res = await axios.post(`${endpoints.enrollments}/${enrollmentId}/accept`);
  return res.data;
}

/** Reject a pending enrollment, or discard a staged admin/teacher change. */
export async function rejectEnrollment(enrollmentId: string, reason: string) {
  const res = await axios.post(`${endpoints.enrollments}/${enrollmentId}/reject`, { reason });
  return res.data;
}

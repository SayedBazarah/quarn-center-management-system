import type { IStudentItem, IStudentOption, IStudentCreateInput } from 'src/types/student';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Dependency-free data layer (no SWR in this kit): small axios hooks with a
// `refetch` callback for mutations to trigger. The shared axios instance already
// carries the Bearer token (set in auth `setSession`).
// ----------------------------------------------------------------------

type Paginated<T> = { data: T[]; meta: { total: number; page: number; limit: number } };

const withId = (doc: any): IStudentItem => ({ ...doc, id: doc._id });

// ----------------------------------------------------------------------

export function useGetStudents() {
  const [students, setStudents] = useState<IStudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<Paginated<any>>(endpoints.students, { params: { limit: 100 } });
      setStudents(res.data.data.map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  return { students, loading, error, refetch: fetchStudents };
}

// ----------------------------------------------------------------------

export function useGetStudent(id?: string) {
  const [student, setStudent] = useState<IStudentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStudent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any>(`${endpoints.students}/${id}`);
      setStudent(withId(res.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchStudent();
  }, [fetchStudent]);

  return { student, loading, error, refetch: fetchStudent };
}

// ----------------------------------------------------------------------

/**
 * Pending students awaiting approval, branch-scoped to the current approver by
 * the API (`GET /api/students/pending` returns a plain array). Powers the
 * Approvals page.
 */
export function useGetPendingStudents() {
  const [students, setStudents] = useState<IStudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any[]>(`${endpoints.students}/pending`);
      setStudents((res.data ?? []).map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pending students');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  return { students, loading, error, refetch: fetchPending };
}

// ----------------------------------------------------------------------
// Options for the create-form dropdowns.
// ----------------------------------------------------------------------

export type StudentFormOptions = {
  branches: IStudentOption[];
  courses: IStudentOption[];
  admins: IStudentOption[];
  teachers: IStudentOption[];
  loading: boolean;
};

export function useStudentFormOptions(enabled = true): StudentFormOptions {
  const [state, setState] = useState<Omit<StudentFormOptions, 'loading'>>({
    branches: [],
    courses: [],
    admins: [],
    teachers: [],
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    (async () => {
      setLoading(true);
      // Fetch INDEPENDENTLY (allSettled). A Teacher doesn't hold READ.USER, so
      // /api/users 403s for them — with Promise.all that would reject the whole
      // chain and the branches/courses dropdowns would render empty (the bug
      // this comment is about). With allSettled, each dropdown loads on its
      // own permissions.
      const [branchesRes, coursesRes, usersRes] = await Promise.allSettled([
        axios.get<Paginated<any>>(endpoints.branches, { params: { limit: 100 } }),
        axios.get<Paginated<any>>(endpoints.courses, { params: { limit: 100 } }),
        axios.get<Paginated<any>>(endpoints.users, { params: { limit: 100 } }),
      ]);
      if (!active) {
        setLoading(false);
        return;
      }

      const roleName = (u: any) => u.roleId?.name ?? '';
      const toOption = (d: any): IStudentOption => ({ value: d._id, label: d.name });
      // Staff options also expose the branches they work in (branchIds is
      // populated as `{ _id, name }`), so dropdowns can be scoped to a branch.
      const toStaffOption = (d: any): IStudentOption => ({
        value: d._id,
        label: d.name,
        branchIds: (d.branchIds ?? [])
          .map((b: any) => (typeof b === 'string' ? b : b?._id))
          .filter(Boolean),
      });

      const users =
        usersRes.status === 'fulfilled' ? (usersRes.value.data.data ?? []) : [];

      setState({
        branches:
          branchesRes.status === 'fulfilled'
            ? branchesRes.value.data.data.map(toOption)
            : [],
        courses:
          coursesRes.status === 'fulfilled'
            ? coursesRes.value.data.data.map(toOption)
            : [],
        admins: users
          .filter((u: any) => ['Admin', 'Owner', 'Supervisor'].includes(roleName(u)))
          .map(toStaffOption),
        teachers: users.filter((u: any) => roleName(u) === 'Teacher').map(toStaffOption),
      });
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [enabled]);

  return { ...state, loading };
}

// ----------------------------------------------------------------------

/** Shifts belong to a branch; fetched on demand when a branch is picked. */
export function useBranchShifts(branchId?: string) {
  const [shifts, setShifts] = useState<IStudentOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!branchId) {
      setShifts([]);
      return undefined;
    }
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await axios.get<any>(`${endpoints.branches}/${branchId}/shifts`);
        const list = Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
        if (active) {
          setShifts(
            list.map((s: any) => ({
              value: s._id,
              label: s.startTime ? `${s.name} (${s.startTime}–${s.endTime})` : s.name,
            }))
          );
        }
      } catch {
        if (active) setShifts([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [branchId]);

  return { shifts, loading };
}

// ----------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------

// Strip empty optional strings so Zod `.optional()` is satisfied.
function cleanPayload(payload: IStudentCreateInput) {
  const body: Record<string, unknown> = {};
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) body[key] = value;
  });
  return body;
}

export async function createStudent(payload: IStudentCreateInput) {
  const res = await axios.post(endpoints.students, cleanPayload(payload));
  return res.data;
}

export async function updateStudent(id: string, payload: IStudentCreateInput) {
  const res = await axios.patch(`${endpoints.students}/${id}`, cleanPayload(payload));
  return res.data;
}

export async function deleteStudent(id: string) {
  await axios.delete(`${endpoints.students}/${id}`);
}

export async function acceptStudent(id: string) {
  await axios.post(`${endpoints.students}/${id}/accept`);
}

export async function rejectStudent(id: string, reason: string) {
  await axios.post(`${endpoints.students}/${id}/reject`, { reason });
}

export async function fireStudent(id: string, reason: string) {
  await axios.post(`${endpoints.students}/${id}/fire`, { reason });
}

export async function reactivateStudent(id: string) {
  await axios.post(`${endpoints.students}/${id}/reactivate`);
}

/** Send a rejected/dropped-out student back into the approval queue (→ pending). */
export async function reviewStudent(id: string) {
  await axios.post(`${endpoints.students}/${id}/review`);
}

export async function graduateStudent(id: string) {
  await axios.post(`${endpoints.students}/${id}/graduate`);
}

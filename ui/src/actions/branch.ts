import type { IStudentItem } from 'src/types/student';
import type { IBranchItem, IShiftCreateInput, IBranchCreateInput } from 'src/types/branch';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Dependency-free axios hooks (no SWR). Mirrors src/actions/student.ts.
// ----------------------------------------------------------------------

type Paginated<T> = { data: T[]; meta: { total: number; page: number; limit: number } };

const withId = (doc: any): IBranchItem => ({ ...doc, id: doc._id, shifts: doc.shifts ?? [] });

// ----------------------------------------------------------------------

export function useGetBranches() {
  const [branches, setBranches] = useState<IBranchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBranches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<Paginated<any>>(endpoints.branches, { params: { limit: 100 } });
      setBranches(res.data.data.map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load branches');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  return { branches, loading, error, refetch: fetchBranches };
}

// ----------------------------------------------------------------------

export function useGetBranch(id?: string) {
  const [branch, setBranch] = useState<IBranchItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBranch = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any>(`${endpoints.branches}/${id}`);
      setBranch(withId(res.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load branch');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchBranch();
  }, [fetchBranch]);

  return { branch, loading, error, refetch: fetchBranch };
}

// ----------------------------------------------------------------------

/** Students assigned to this branch — for the branch's Students tab. */
export function useGetStudentsByBranch(branchId?: string) {
  const [students, setStudents] = useState<IStudentItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!branchId) {
      setStudents([]);
      return undefined;
    }
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const res = await axios.get<Paginated<any>>(endpoints.students, {
          params: { branchId, limit: 100 },
        });
        if (active) setStudents(res.data.data.map((s: any) => ({ ...s, id: s._id })));
      } catch {
        if (active) setStudents([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [branchId]);

  return { students, loading };
}

// ----------------------------------------------------------------------
// Branch mutations
// ----------------------------------------------------------------------

function cleanBranch(payload: IBranchCreateInput) {
  const body: Record<string, unknown> = { name: payload.name, isActive: payload.isActive };
  if (payload.address) body.address = payload.address;
  if (payload.phone) body.phone = payload.phone;
  return body;
}

export async function createBranch(payload: IBranchCreateInput) {
  const res = await axios.post(endpoints.branches, cleanBranch(payload));
  return res.data;
}

export async function updateBranch(id: string, payload: IBranchCreateInput) {
  const res = await axios.patch(`${endpoints.branches}/${id}`, cleanBranch(payload));
  return res.data;
}

export async function deleteBranch(id: string) {
  await axios.delete(`${endpoints.branches}/${id}`);
}

// ----------------------------------------------------------------------
// Shift mutations (nested under a branch)
// ----------------------------------------------------------------------

function cleanShift(payload: IShiftCreateInput) {
  const body: Record<string, unknown> = {
    name: payload.name,
    registrationFee: payload.registrationFee,
    subscriptionFee: payload.subscriptionFee,
    isActive: payload.isActive,
  };
  if (payload.startTime) body.startTime = payload.startTime;
  if (payload.endTime) body.endTime = payload.endTime;
  return body;
}

export async function createShift(branchId: string, payload: IShiftCreateInput) {
  const res = await axios.post(`${endpoints.branches}/${branchId}/shifts`, cleanShift(payload));
  return res.data;
}

export async function updateShift(branchId: string, shiftId: string, payload: IShiftCreateInput) {
  const res = await axios.patch(
    `${endpoints.branches}/${branchId}/shifts/${shiftId}`,
    cleanShift(payload)
  );
  return res.data;
}

export async function deleteShift(branchId: string, shiftId: string) {
  await axios.delete(`${endpoints.branches}/${branchId}/shifts/${shiftId}`);
}

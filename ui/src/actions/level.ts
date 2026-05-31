import type { ILevelItem, ILevelMembership, ILevelCreateInput } from 'src/types/level';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Dependency-free axios hooks (no SWR). Mirrors src/actions/course.ts.
// ----------------------------------------------------------------------

type Paginated<T> = { data: T[]; meta: { total: number; page: number; limit: number } };

const withId = (doc: any): ILevelItem => ({
  ...doc,
  id: doc._id,
  courseIds: doc.courseIds ?? [],
  teachers: doc.teachers ?? [],
  memberCount: doc.memberCount ?? 0,
});

const memberWithId = (doc: any): ILevelMembership => ({ ...doc, id: doc._id });

// ----------------------------------------------------------------------

/** All levels; optionally filtered to those taught by `teacherId`. */
export function useGetLevels(teacherId?: string) {
  const [levels, setLevels] = useState<ILevelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLevels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, unknown> = { limit: 100 };
      if (teacherId) params.teacherId = teacherId;
      const res = await axios.get<Paginated<any>>(endpoints.levels, { params });
      setLevels(res.data.data.map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load levels');
    } finally {
      setLoading(false);
    }
  }, [teacherId]);

  useEffect(() => {
    fetchLevels();
  }, [fetchLevels]);

  return { levels, loading, error, refetch: fetchLevels };
}

// ----------------------------------------------------------------------

export function useGetLevel(id?: string) {
  const [level, setLevel] = useState<ILevelItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLevel = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any>(`${endpoints.levels}/${id}`);
      setLevel(withId(res.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load level');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchLevel();
  }, [fetchLevel]);

  return { level, loading, error, refetch: fetchLevel };
}

// ----------------------------------------------------------------------

/** Students registered in a level (each paired with a teacher). */
export function useGetLevelMembers(levelId?: string) {
  const [members, setMembers] = useState<ILevelMembership[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMembers = useCallback(async () => {
    if (!levelId) {
      setMembers([]);
      return;
    }
    setLoading(true);
    try {
      const res = await axios.get<any[]>(`${endpoints.levels}/${levelId}/members`);
      setMembers((res.data ?? []).map(memberWithId));
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, [levelId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  return { members, loading, refetch: fetchMembers };
}

// ----------------------------------------------------------------------

/** Every level membership (one per registered student) — powers the students
 * list Level column + filter. */
export function useGetAllMemberships() {
  const [memberships, setMemberships] = useState<ILevelMembership[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMemberships = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get<any[]>(`${endpoints.levels}/memberships`);
      setMemberships((res.data ?? []).map(memberWithId));
    } catch {
      setMemberships([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMemberships();
  }, [fetchMemberships]);

  return { memberships, loading, refetch: fetchMemberships };
}

// ----------------------------------------------------------------------

/** The level a student belongs to (0 or 1), via the flat membership lookup. */
export function useGetStudentLevel(studentId?: string) {
  const [membership, setMembership] = useState<ILevelMembership | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMembership = useCallback(async () => {
    if (!studentId) {
      setMembership(null);
      return;
    }
    setLoading(true);
    try {
      const res = await axios.get<any[]>(`${endpoints.levels}/memberships`, {
        params: { studentId },
      });
      const list = (res.data ?? []).map(memberWithId);
      setMembership(list[0] ?? null);
    } catch {
      setMembership(null);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchMembership();
  }, [fetchMembership]);

  return { membership, loading, refetch: fetchMembership };
}

// ----------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------

function cleanPayload(payload: ILevelCreateInput) {
  const body: Record<string, unknown> = {
    name: payload.name,
    courseIds: payload.courseIds ?? [],
    order: payload.order,
    isActive: payload.isActive,
  };
  if (payload.description) body.description = payload.description;
  return body;
}

export async function createLevel(payload: ILevelCreateInput) {
  const res = await axios.post(endpoints.levels, cleanPayload(payload));
  return res.data;
}

export async function updateLevel(id: string, payload: ILevelCreateInput) {
  const res = await axios.patch(`${endpoints.levels}/${id}`, cleanPayload(payload));
  return res.data;
}

export async function deleteLevel(id: string) {
  await axios.delete(`${endpoints.levels}/${id}`);
}

export async function registerMember(
  levelId: string,
  payload: { studentId: string; teacherId: string }
) {
  const res = await axios.post(`${endpoints.levels}/${levelId}/members`, payload);
  return res.data;
}

export async function updateMemberTeacher(levelId: string, memberId: string, teacherId: string) {
  const res = await axios.patch(`${endpoints.levels}/${levelId}/members/${memberId}`, {
    teacherId,
  });
  return res.data;
}

export async function removeMember(levelId: string, memberId: string) {
  await axios.delete(`${endpoints.levels}/${levelId}/members/${memberId}`);
}

import type { IStudentItem } from 'src/types/student';
import type { ICourseItem, ICourseCreateInput } from 'src/types/course';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Dependency-free axios hooks (no SWR). Mirrors src/actions/student.ts.
// ----------------------------------------------------------------------

type Paginated<T> = { data: T[]; meta: { total: number; page: number; limit: number } };

const withId = (doc: any): ICourseItem => ({ ...doc, id: doc._id });

// ----------------------------------------------------------------------

export function useGetCourses() {
  const [courses, setCourses] = useState<ICourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<Paginated<any>>(endpoints.courses, { params: { limit: 100000 } });
      setCourses(res.data.data.map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return { courses, loading, error, refetch: fetchCourses };
}

// ----------------------------------------------------------------------

export function useGetCourse(id?: string) {
  const [course, setCourse] = useState<ICourseItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourse = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any>(`${endpoints.courses}/${id}`);
      setCourse(withId(res.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load course');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  return { course, loading, error, refetch: fetchCourse };
}

// ----------------------------------------------------------------------

/**
 * Students enrolled in this course — for the course's Students tab. Sourced from
 * enrollments (students aren't assigned to a single course; they have
 * enrollments). One row per student, de-duped across multiple enrollments.
 */
export function useGetStudentsByCourse(courseId?: string) {
  const [students, setStudents] = useState<IStudentItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!courseId) {
      setStudents([]);
      return undefined;
    }
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const res = await axios.get<any[]>(endpoints.enrollments, { params: { courseId } });
        if (!active) return;
        const byId = new Map<string, IStudentItem>();
        (res.data ?? []).forEach((e: any) => {
          const s = e.studentId;
          if (s?._id && !byId.has(s._id)) byId.set(s._id, { ...s, id: s._id });
        });
        setStudents([...byId.values()]);
      } catch {
        if (active) setStudents([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [courseId]);

  return { students, loading };
}

// ----------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------

function cleanPayload(payload: ICourseCreateInput) {
  const body: Record<string, unknown> = {
    name: payload.name,
    durationUnit: payload.durationUnit,
    price: payload.price,
    order: payload.order,
    isActive: payload.isActive,
    isLevel: payload.isLevel,
  };
  if (payload.duration !== undefined && payload.duration !== null) body.duration = payload.duration;
  if (payload.description) body.description = payload.description;
  return body;
}

export async function createCourse(payload: ICourseCreateInput) {
  const res = await axios.post(endpoints.courses, cleanPayload(payload));
  return res.data;
}

export async function updateCourse(id: string, payload: ICourseCreateInput) {
  const res = await axios.patch(`${endpoints.courses}/${id}`, cleanPayload(payload));
  return res.data;
}

export async function deleteCourse(id: string) {
  await axios.delete(`${endpoints.courses}/${id}`);
}

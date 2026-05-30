import type { ILevelCourseRef, ILevelTeacherRef } from 'src/types/level';

// ----------------------------------------------------------------------

/** Comma-joined names, or em dash when empty. */
export function fNames(items?: (ILevelCourseRef | ILevelTeacherRef)[]): string {
  if (!items || items.length === 0) return '—';
  return items.map((i) => i.name).join(', ');
}

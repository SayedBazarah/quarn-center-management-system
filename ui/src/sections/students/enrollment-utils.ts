import type { LabelColor } from 'src/components/label';

import dayjs from 'dayjs';

// ----------------------------------------------------------------------

/**
 * Result of the enrollment late-status calculation. `kind` is an i18n key under
 * `students:enrollmentCard.lateBadge.*`; the component renders the label by
 * looking it up with `t` and passing `days` as the placeholder.
 */
export type LateBadge = {
  color: LabelColor;
  kind: 'overdueDays' | 'overdueMonths' | 'overdueYears';
  days: number;
  /** Course end date (YYYY-MM-DD) — for the tooltip. */
  endDate: string;
};

const UNIT_MAP: Record<string, dayjs.ManipulateType> = {
  DAY: 'day',
  WEEK: 'week',
  MONTH: 'month',
};

/**
 * Late iff (startDate + duration · durationUnit) is before today. No badge in
 * any other case — courses that haven't yet ended are not "late" by definition.
 * Overdue days are humanized to days/months/years so a long-stale enrollment
 * reads as "Overdue 8y" rather than four-digit days.
 */
export function getLateBadge(
  startDate?: string,
  course?: { duration?: number; durationUnit?: string } | null,
): LateBadge | null {
  if (!startDate || !course?.duration || !course?.durationUnit) return null;
  const unit = UNIT_MAP[course.durationUnit];
  if (!unit) return null;

  // Count the day boundary in Egypt time (see utils/dayjs-config).
  const today = dayjs().tz().startOf('day');
  const end = dayjs(startDate).tz().startOf('day').add(course.duration, unit);
  if (!end.isBefore(today, 'day')) return null;

  const daysOverdue = today.diff(end, 'day');
  const endDate = end.format('YYYY-MM-DD');
  if (daysOverdue >= 365) {
    return { kind: 'overdueYears', days: Math.floor(daysOverdue / 365), color: 'error', endDate };
  }
  if (daysOverdue >= 30) {
    return { kind: 'overdueMonths', days: Math.floor(daysOverdue / 30), color: 'error', endDate };
  }
  return { kind: 'overdueDays', days: daysOverdue, color: 'error', endDate };
}

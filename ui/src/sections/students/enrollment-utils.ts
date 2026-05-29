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
  kind:
    | 'startsIn'
    | 'dueToday'
    | 'daysUntilLate'
    | 'overdueDays'
    | 'overdueMonths'
    | 'overdueYears';
  days?: number;
  /** Next monthly due (YYYY-MM-DD) — for the tooltip on countdown variants. */
  nextDueDate?: string;
  /** Course end date (YYYY-MM-DD) — set on overdue variants. */
  endDate?: string;
};

const UNIT_MAP: Record<string, dayjs.ManipulateType> = {
  DAY: 'day',
  WEEK: 'week',
  MONTH: 'month',
};

/**
 * Compute the enrollment's status pill:
 *  - hasn't started yet  → countdown to start (info)
 *  - course already over → "overdue Xd/mo/y" (error)
 *  - otherwise           → countdown to the next monthly subscription due date,
 *                          capped at the course end so we don't roll past it
 */
export function getLateBadge(
  startDate?: string,
  course?: { duration?: number; durationUnit?: string } | null,
): LateBadge | null {
  if (!startDate) return null;

  const today = dayjs().startOf('day');
  const start = dayjs(startDate).startOf('day');

  // Course end (start + duration * unit), if both fields are set.
  let end: dayjs.Dayjs | null = null;
  if (course?.duration && course?.durationUnit) {
    const unit = UNIT_MAP[course.durationUnit];
    if (unit) end = start.add(course.duration, unit).startOf('day');
  }

  // Not started yet.
  if (start.isAfter(today)) {
    return {
      kind: 'startsIn',
      days: start.diff(today, 'day'),
      color: 'info',
      endDate: end?.format('YYYY-MM-DD'),
    };
  }

  // Course has ended → overdue (the enrollment should have been completed).
  if (end && end.isBefore(today, 'day')) {
    const daysOverdue = today.diff(end, 'day');
    const endStr = end.format('YYYY-MM-DD');
    if (daysOverdue >= 365) {
      return {
        kind: 'overdueYears',
        days: Math.floor(daysOverdue / 365),
        color: 'error',
        endDate: endStr,
      };
    }
    if (daysOverdue >= 30) {
      return {
        kind: 'overdueMonths',
        days: Math.floor(daysOverdue / 30),
        color: 'error',
        endDate: endStr,
      };
    }
    return { kind: 'overdueDays', days: daysOverdue, color: 'error', endDate: endStr };
  }

  // Monthly subscription cycle — first bill due one month after start.
  let due = start.add(1, 'month');
  while (due.isBefore(today, 'day')) {
    due = due.add(1, 'month');
  }
  // Don't roll past the course end — if the next monthly bill would land
  // after the final day of the course, cap it at the end.
  if (end && due.isAfter(end, 'day')) {
    due = end;
  }

  const daysLeft = due.diff(today, 'day');
  const color: LabelColor = daysLeft <= 3 ? 'error' : daysLeft <= 7 ? 'warning' : 'success';
  const nextDueDate = due.format('YYYY-MM-DD');
  if (daysLeft === 0) {
    return { kind: 'dueToday', color, nextDueDate };
  }
  return { kind: 'daysUntilLate', days: daysLeft, color, nextDueDate };
}

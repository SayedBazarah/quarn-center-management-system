import type { LabelColor } from 'src/components/label';

import dayjs from 'dayjs';

// ----------------------------------------------------------------------

export type LateCountdown = {
  label: string;
  color: LabelColor;
  tooltip: string;
};

/**
 * Monthly subscription cycle: a student becomes "late" once a month lapses from
 * the start date without renewal. Returns a live countdown to the next monthly
 * due date (start + N months). Recomputed on every render so it stays current.
 */
export function getLateCountdown(startDate?: string): LateCountdown | null {
  if (!startDate) return null;

  const today = dayjs().startOf('day');
  const start = dayjs(startDate).startOf('day');

  // Not started yet.
  if (start.isAfter(today)) {
    const days = start.diff(today, 'day');
    return {
      label: `Starts in ${days}d`,
      color: 'info',
      tooltip: `Course starts on ${start.format('DD MMM YYYY')}`,
    };
  }

  // First payment is due one month after start; roll forward to the next due date.
  let due = start.add(1, 'month');
  while (due.isBefore(today, 'day')) {
    due = due.add(1, 'month');
  }

  const daysLeft = due.diff(today, 'day');
  const color: LabelColor = daysLeft <= 3 ? 'error' : daysLeft <= 7 ? 'warning' : 'success';
  const label = daysLeft === 0 ? 'Due today' : `${daysLeft}d until late`;

  return {
    label,
    color,
    tooltip: `Next monthly payment due ${due.format('DD MMM YYYY')} — the student becomes late after this date`,
  };
}

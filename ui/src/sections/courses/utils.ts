import type { DurationUnit } from 'src/types/course';

// ----------------------------------------------------------------------

export const COURSE_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export const DURATION_UNIT_OPTIONS: { value: DurationUnit; label: string }[] = [
  { value: 'DAY', label: 'Days' },
  { value: 'WEEK', label: 'Weeks' },
  { value: 'MONTH', label: 'Months' },
];

export const CURRENCY = 'EGP';

export function fPrice(value?: number): string {
  const n = Number(value ?? 0);
  return n === 0 ? 'Free' : `${CURRENCY} ${n.toLocaleString()}`;
}

export function fDuration(duration?: number, unit?: DurationUnit): string {
  if (!duration) return '—';
  const base = (unit ?? 'MONTH').toLowerCase();
  return `${duration} ${base}${duration > 1 ? 's' : ''}`;
}

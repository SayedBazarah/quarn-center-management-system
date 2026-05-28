// ----------------------------------------------------------------------

export const BRANCH_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

/** Default display currency (fees are stored as plain numbers on the shift). */
export const CURRENCY = 'EGP';

export function fFee(value?: number): string {
  const n = Number(value ?? 0);
  return `${CURRENCY} ${n.toLocaleString()}`;
}

export function fShiftTime(startTime?: string, endTime?: string): string {
  if (startTime && endTime) return `${startTime} – ${endTime}`;
  if (startTime) return `From ${startTime}`;
  if (endTime) return `Until ${endTime}`;
  return '—';
}

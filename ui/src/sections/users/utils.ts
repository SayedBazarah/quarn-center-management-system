import type { LabelColor } from 'src/components/label';

// ----------------------------------------------------------------------

export const USER_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
];

/** Stable-ish color per role name so labels read consistently across the app. */
export function getRoleColor(roleName?: string): LabelColor {
  switch (roleName) {
    case 'Owner':
      return 'error';
    case 'Admin':
      return 'info';
    case 'Supervisor':
      return 'secondary';
    case 'Teacher':
      return 'success';
    case 'Accountant':
      return 'warning';
    default:
      return 'default';
  }
}

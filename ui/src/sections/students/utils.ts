import type { LabelColor } from 'src/components/label';
import type { StudentStatus } from 'src/types/student';

// ----------------------------------------------------------------------

export const STUDENT_STATUS_OPTIONS: { value: StudentStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'LATE', label: 'Late' },
  { value: 'GRADUATED', label: 'Graduated' },
  { value: 'DROPOUT', label: 'Dropout' },
  { value: 'REJECTED', label: 'Rejected' },
];

export const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
];

export function getStatusColor(status: StudentStatus): LabelColor {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'PENDING':
      return 'warning';
    case 'LATE':
      return 'warning';
    case 'GRADUATED':
      return 'info';
    case 'DROPOUT':
      return 'error';
    case 'REJECTED':
      return 'error';
    default:
      return 'default';
  }
}

export function getStatusLabel(status: StudentStatus): string {
  return STUDENT_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

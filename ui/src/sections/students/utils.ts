import type { LabelColor } from 'src/components/label';
import type { StudentStatus } from 'src/types/student';

import { useMemo } from 'react';

import { useTranslate } from 'src/locales';

// ----------------------------------------------------------------------

const STATUS_VALUES: StudentStatus[] = ['PENDING', 'ACTIVE', 'LATE', 'GRADUATED', 'DROPOUT', 'REJECTED'];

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

/**
 * Status label + options helper, translation-aware. Use inside React components
 * via the hook so labels update when the user switches language.
 */
export function useStudentStatus() {
  const { t } = useTranslate('students');

  return useMemo(() => {
    const getLabel = (status: StudentStatus): string =>
      t(`statusLabels.${status}`, { defaultValue: status });

    const options = STATUS_VALUES.map((value) => ({ value, label: getLabel(value) }));

    return { getLabel, options };
  }, [t]);
}

import type { IEnrollmentItem } from 'src/types/enrollment';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';

import { useTranslate } from 'src/locales';

import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

import { ApprovalEnrollmentCard } from './approval-enrollment-card';

// ----------------------------------------------------------------------

type Props = {
  enrollments: IEnrollmentItem[];
  loading: boolean;
  error: string | null;
  onChanged: () => void;
};

export function ApprovalsEnrollmentsTab({ enrollments, loading, error, onChanged }: Props) {
  const { t } = useTranslate('approvals');

  if (loading) return <LoadingScreen />;

  if (error || enrollments.length === 0) {
    return (
      <Card>
        <EmptyContent
          title={error ?? t('enrollments.emptyTitle')}
          description={error ? undefined : t('enrollments.emptySubtitle')}
          sx={{ py: 8 }}
        />
      </Card>
    );
  }

  return (
    <Box
      sx={{
        gap: 3,
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
      }}
    >
      {enrollments.map((enrollment) => (
        <ApprovalEnrollmentCard key={enrollment.id} enrollment={enrollment} onChanged={onChanged} />
      ))}
    </Box>
  );
}

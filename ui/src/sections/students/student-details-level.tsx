import type { IStudentItem } from 'src/types/student';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Divider from '@mui/material/Divider';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { fDate } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { useGetStudentLevel } from 'src/actions/level';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

import { usePermissions } from 'src/auth/hooks';

import { StudentLevelAssignDialog } from './student-level-assign-dialog';

// ----------------------------------------------------------------------

type Props = { student: IStudentItem };

function DetailRow({ icon, label, value }: { icon: string; label: string; value?: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', typography: 'body2' }}>
      <Iconify icon={icon as any} width={20} sx={{ color: 'text.disabled', flexShrink: 0, mt: 0.25 }} />
      <Box sx={{ color: 'text.secondary', width: 110, flexShrink: 0 }}>{label}</Box>
      <Box sx={{ flex: '1 1 auto', fontWeight: 'fontWeightMedium' }}>{value || '—'}</Box>
    </Box>
  );
}

export function StudentDetailsLevel({ student }: Props) {
  const { t } = useTranslate(['students', 'common']);
  const { has } = usePermissions();
  const { membership, loading, refetch } = useGetStudentLevel(student.id);

  const assignDialog = useBoolean();

  const canManage = has('UPDATE.LEVEL');
  const isActive = student.status === 'ACTIVE';

  if (loading) return <LoadingScreen />;

  const renderAddButton = () => {
    if (!canManage) return null;
    const button = (
      <Button
        variant="contained"
        startIcon={<Iconify icon="mingcute:add-line" />}
        onClick={assignDialog.onTrue}
        disabled={!isActive}
      >
        {t('details.level.addButton')}
      </Button>
    );
    // An inactive student can't be registered (backend enforces it too).
    return isActive ? button : <Tooltip title={t('details.level.notActive')}><span>{button}</span></Tooltip>;
  };

  // `levelId` is populated as `{ _id, name, isActive }` by the memberships lookup.
  const level =
    membership && typeof membership.levelId === 'object' ? membership.levelId : null;

  return (
    <>
      {!membership ? (
        <Card>
          <CardHeader title={t('details.level.title')} action={renderAddButton()} />
          <EmptyContent
            title={t('details.level.emptyTitle')}
            description={t('details.level.emptySubtitle')}
            sx={{ py: 8 }}
          />
        </Card>
      ) : (
        <Card sx={{ maxWidth: 520 }}>
          <CardHeader title={t('details.level.title')} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow
              icon="solar:users-group-rounded-bold"
              label={t('details.level.title')}
              value={
                level ? (
                  <Link
                    component={RouterLink}
                    href={paths.dashboard.level.details(level._id)}
                    color="inherit"
                  >
                    {level.name}
                  </Link>
                ) : (
                  '—'
                )
              }
            />
            <DetailRow
              icon="solar:user-rounded-bold"
              label={t('details.level.teacher')}
              value={membership.teacherId?.name}
            />
            <DetailRow
              icon="solar:calendar-date-bold"
              label={t('details.level.joined')}
              value={fDate(membership.joinedAt)}
            />
          </Stack>

          {level && (
            <>
              <Divider sx={{ borderStyle: 'dashed' }} />
              <Box sx={{ p: 3 }}>
                <Link
                  component={RouterLink}
                  href={paths.dashboard.level.details(level._id)}
                  sx={{ typography: 'body2', display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
                >
                  <Iconify icon="solar:eye-bold" width={18} />
                  {t('details.level.viewLevel')}
                </Link>
              </Box>
            </>
          )}
        </Card>
      )}

      <StudentLevelAssignDialog
        open={assignDialog.value}
        studentId={student.id}
        onClose={assignDialog.onFalse}
        onSuccess={() => {
          assignDialog.onFalse();
          refetch();
        }}
      />
    </>
  );
}

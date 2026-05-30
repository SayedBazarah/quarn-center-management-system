import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { useUrlTab } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';
import { reviewStudent, useGetStudent } from 'src/actions/student';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { usePermissions } from 'src/auth/hooks';

import { StudentFormDialog } from '../student-form-dialog';
import { getStatusColor, useStudentStatus } from '../utils';
import { StudentDetailsInfo } from '../student-details-info';
import { StudentDetailsLogs } from '../student-details-logs';
import { StudentDetailsLevel } from '../student-details-level';
import { StudentDetailsCourses } from '../student-details-courses';
import { StudentDetailsPayments } from '../student-details-payments';
import { StudentDetailsCalendar } from '../student-details-calendar';

// ----------------------------------------------------------------------

type Props = { id: string };

export function StudentDetailsView({ id }: Props) {
  const { t } = useTranslate(['students', 'common']);
  const { getLabel } = useStudentStatus();

  const TABS = [
    { value: 'info', label: t('details.tabs.info'), icon: <Iconify icon="solar:user-id-bold" /> },
    { value: 'courses', label: t('details.tabs.courses'), icon: <Iconify icon="solar:notebook-bold-duotone" /> },
    { value: 'level', label: t('details.tabs.level'), icon: <Iconify icon="solar:users-group-rounded-bold" /> },
    { value: 'payments', label: t('details.tabs.payments'), icon: <Iconify icon="solar:bill-list-bold-duotone" /> },
    { value: 'calendar', label: t('details.tabs.calendar'), icon: <Iconify icon="solar:calendar-date-bold" /> },
    { value: 'logs', label: t('details.tabs.logs'), icon: <Iconify icon="solar:clock-circle-bold" /> },
  ];

  const tabs = useUrlTab('info');
  const editDialog = useBoolean();
  const reviewing = useBoolean();

  const { has, isSuperAdmin, userId } = usePermissions();
  const { student, loading, error, refetch } = useGetStudent(id);

  const handleReview = async () => {
    reviewing.onTrue();
    try {
      await reviewStudent(id);
      toast.success('Sent back for re-review');
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Re-review failed');
    } finally {
      reviewing.onFalse();
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (error || !student) {
    return (
      <DashboardContent>
        <CustomBreadcrumbs
          heading={t('details.heading')}
          backHref={paths.dashboard.student.root}
          links={[
            { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
            { name: t('list.title'), href: paths.dashboard.student.root },
            { name: t('common:breadcrumbs.notFound') },
          ]}
          sx={{ mb: { xs: 3, md: 5 } }}
        />
        <EmptyContent
          title={t('details.notFound.title')}
          description={error ?? t('details.notFound.subtitle')}
          sx={{ py: 10 }}
        />
      </DashboardContent>
    );
  }

  // Re-review reopens a student for the approval queue. Approvers (ACCEPT.STUDENT
  // / Owner) may re-review any rejected OR dropped-out student; a Supervisor may
  // resubmit only a REJECTED student they themselves registered.
  const isApprover = isSuperAdmin || has('ACCEPT.STUDENT');
  const canReview =
    has('REVIEW.STUDENT') &&
    (isApprover
      ? student.status === 'REJECTED' || student.status === 'DROPOUT'
      : student.status === 'REJECTED' && !!student.createdBy && student.createdBy === userId);

  // The Payments tab is for fee-handling roles (Owner/Admin/Accountant); the
  // Level tab needs READ.LEVEL (Owner/Admin). Hide each from roles that lack the
  // permission (e.g. Supervisor/Teacher).
  const canReadPayment = has('READ.PAYMENT');
  const canReadLevel = has('READ.LEVEL');
  const visibleTabs = TABS.filter(
    (tab) =>
      (tab.value !== 'payments' || canReadPayment) && (tab.value !== 'level' || canReadLevel)
  );

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={student.name}
        backHref={paths.dashboard.student.root}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('list.title'), href: paths.dashboard.student.root },
          { name: student.name },
        ]}
        action={
          <Button
            onClick={editDialog.onTrue}
            variant="contained"
            startIcon={<Iconify icon="solar:pen-bold" />}
          >
            {t('details.editButton')}
          </Button>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      {student.pendingChange && (
        <Alert severity="info" icon={<Iconify icon="solar:clock-circle-bold" />} sx={{ mb: 3 }}>
          {t('details.pendingEditBanner')}
        </Alert>
      )}

      <Card sx={{ mb: 3, p: 3 }}>
        <Box sx={{ gap: 2, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
          <Avatar alt={student.name} src={student.avatar} sx={{ width: 64, height: 64 }}>
            {student.name.charAt(0).toUpperCase()}
          </Avatar>

          <Stack sx={{ flex: '1 1 auto' }}>
            <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="h5">{student.name}</Typography>
              <Label variant="soft" color={getStatusColor(student.status)}>
                {getLabel(student.status)}
              </Label>
              {canReview && (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={handleReview}
                  loading={reviewing.value}
                  startIcon={<Iconify icon="solar:restart-bold" />}
                >
                  {t('row.reReview')}
                </Button>
              )}
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {student.phone}
              {student.email ? ` · ${student.email}` : ''}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              {student.branchId?.name}
              {student.shiftId?.name ? ` · ${t('details.shiftSuffix', { shift: student.shiftId.name })}` : ''}
            </Typography>
          </Stack>
        </Box>
      </Card>

      <Tabs value={tabs.value} onChange={tabs.onChange} sx={{ mb: 3 }}>
        {visibleTabs.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} icon={tab.icon} iconPosition="start" />
        ))}
      </Tabs>

      {tabs.value === 'info' && <StudentDetailsInfo student={student} />}
      {tabs.value === 'courses' && <StudentDetailsCourses student={student} />}
      {tabs.value === 'level' && canReadLevel && <StudentDetailsLevel student={student} />}
      {tabs.value === 'payments' && canReadPayment && <StudentDetailsPayments student={student} />}
      {tabs.value === 'calendar' && <StudentDetailsCalendar student={student} />}
      {tabs.value === 'logs' && <StudentDetailsLogs student={student} />}

      <StudentFormDialog
        open={editDialog.value}
        onClose={editDialog.onFalse}
        currentStudent={student}
        onSuccess={() => {
          editDialog.onFalse();
          refetch();
        }}
      />
    </DashboardContent>
  );
}

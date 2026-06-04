import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

import { paths } from 'src/routes/paths';
import { useUrlTab } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { useGetPendingUsers } from 'src/actions/user';
import { DashboardContent } from 'src/layouts/dashboard';
import { useGetPendingStudents } from 'src/actions/student';
import { useGetPendingEnrollments } from 'src/actions/enrollment';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { usePermissions } from 'src/auth/hooks';

import { ApprovalsUsersTab } from '../approvals-users-tab';
import { ApprovalsStudentsTab } from '../approvals-students-tab';
import { ApprovalsEnrollmentsTab } from '../approvals-enrollments-tab';

// ----------------------------------------------------------------------

const tabLabel = (text: string, count: number, active: boolean) => (
  <Box sx={{ gap: 1, display: 'inline-flex', alignItems: 'center' }}>
    {text}
    <Label variant={active ? 'filled' : 'soft'} color={count ? 'warning' : 'default'}>
      {count}
    </Label>
  </Box>
);

export function ApprovalsView() {
  const { t } = useTranslate(['approvals', 'common']);

  const { has } = usePermissions();
  const canApproveStudents = has('ACCEPT.STUDENT');
  const canApproveEnrollments = has('ACCEPT.ENROLLMENT');
  const canApproveUsers = has('ACCEPT.USER');

  const students = useGetPendingStudents();
  const enrollments = useGetPendingEnrollments();
  const users = useGetPendingUsers();

  const defaultTab = canApproveStudents
    ? 'students'
    : canApproveEnrollments
      ? 'enrollments'
      : 'users';
  const tabs = useUrlTab(defaultTab);
  const tab = tabs.value;

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Tabs value={tab} onChange={tabs.onChange} sx={{ mb: 3 }}>
        {canApproveStudents && (
          <Tab
            value="students"
            label={tabLabel(t('tabs.students'), students.students.length, tab === 'students')}
            icon={<Iconify icon="solar:user-plus-bold" />}
            iconPosition="start"
          />
        )}
        {canApproveEnrollments && (
          <Tab
            value="enrollments"
            label={tabLabel(
              t('tabs.enrollments'),
              enrollments.enrollments.length,
              tab === 'enrollments'
            )}
            icon={<Iconify icon="solar:notebook-bold-duotone" />}
            iconPosition="start"
          />
        )}
        {canApproveUsers && (
          <Tab
            value="users"
            label={tabLabel(t('tabs.users'), users.users.length, tab === 'users')}
            icon={<Iconify icon="solar:user-id-bold" />}
            iconPosition="start"
          />
        )}
      </Tabs>

      {tab === 'students' && canApproveStudents && (
        <ApprovalsStudentsTab
          students={students.students}
          loading={students.loading}
          error={students.error}
          onChanged={students.refetch}
        />
      )}

      {tab === 'enrollments' && canApproveEnrollments && (
        <ApprovalsEnrollmentsTab
          enrollments={enrollments.enrollments}
          loading={enrollments.loading}
          error={enrollments.error}
          onChanged={enrollments.refetch}
        />
      )}

      {tab === 'users' && canApproveUsers && (
        <ApprovalsUsersTab
          users={users.users}
          loading={users.loading}
          error={users.error}
          onChanged={users.refetch}
        />
      )}
    </DashboardContent>
  );
}

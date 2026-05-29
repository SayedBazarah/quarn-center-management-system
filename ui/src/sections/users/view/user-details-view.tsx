import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { useUrlTab } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { useGetUser } from 'src/actions/user';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { getRoleColor } from '../utils';
import { UserFormDialog } from '../user-form-dialog';
import { UserDetailsInfo } from '../user-details-info';
import { UserDetailsStudents } from '../user-details-students';
import { UserDetailsPermissions } from '../user-details-permissions';

// ----------------------------------------------------------------------

type Props = { id: string };

export function UserDetailsView({ id }: Props) {
  const { t } = useTranslate(['users', 'common']);

  const TABS = [
    { value: 'info', label: t('details.tabs.info'), icon: <Iconify icon="solar:user-id-bold" /> },
    {
      value: 'permissions',
      label: t('details.tabs.permissions'),
      icon: <Iconify icon="solar:shield-keyhole-bold-duotone" />,
    },
    {
      value: 'students',
      label: t('details.tabs.students'),
      icon: <Iconify icon="solar:users-group-rounded-bold" />,
    },
  ];

  const tabs = useUrlTab('info');
  const editDialog = useBoolean();

  const { user, loading, error, refetch } = useGetUser(id);

  if (loading) {
    return <LoadingScreen />;
  }

  if (error || !user) {
    return (
      <DashboardContent>
        <CustomBreadcrumbs
          heading={t('details.heading')}
          backHref={paths.dashboard.user.root}
          links={[
            { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
            { name: t('list.title'), href: paths.dashboard.user.root },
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

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={user.name}
        backHref={paths.dashboard.user.root}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('list.title'), href: paths.dashboard.user.root },
          { name: user.name },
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

      <Card sx={{ mb: 3, p: 3 }}>
        <Box sx={{ gap: 2, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
          <Avatar alt={user.name} sx={{ width: 64, height: 64 }}>
            {user.name.charAt(0).toUpperCase()}
          </Avatar>

          <Stack sx={{ flex: '1 1 auto' }}>
            <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="h5">{user.name}</Typography>
              <Label variant="soft" color={getRoleColor(user.roleId?.name)}>
                {user.roleId?.name ?? '—'}
              </Label>
              <Label variant="soft" color={user.isActive ? 'success' : 'default'}>
                {user.isActive ? t('common:status.active') : t('common:status.inactive')}
              </Label>
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              @{user.username}
              {user.email ? ` · ${user.email}` : ''}
            </Typography>
          </Stack>
        </Box>
      </Card>

      <Tabs value={tabs.value} onChange={tabs.onChange} sx={{ mb: 3 }}>
        {TABS.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} icon={tab.icon} iconPosition="start" />
        ))}
      </Tabs>

      {tabs.value === 'info' && <UserDetailsInfo user={user} />}
      {tabs.value === 'permissions' && <UserDetailsPermissions user={user} />}
      {tabs.value === 'students' && <UserDetailsStudents user={user} />}

      <UserFormDialog
        open={editDialog.value}
        onClose={editDialog.onFalse}
        currentUser={user}
        onSuccess={() => {
          editDialog.onFalse();
          refetch();
        }}
      />
    </DashboardContent>
  );
}

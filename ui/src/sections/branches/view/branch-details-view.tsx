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
import { useGetBranch } from 'src/actions/branch';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { BranchFormDialog } from '../branch-form-dialog';
import { BranchDetailsInfo } from '../branch-details-info';
import { BranchDetailsShifts } from '../branch-details-shifts';
import { BranchDetailsStudents } from '../branch-details-students';

// ----------------------------------------------------------------------

type Props = { id: string };

export function BranchDetailsView({ id }: Props) {
  const { t } = useTranslate(['branches', 'common']);

  const TABS = [
    { value: 'info', label: t('details.tabs.info'), icon: <Iconify icon="solar:home-angle-bold-duotone" /> },
    { value: 'shifts', label: t('details.tabs.shifts'), icon: <Iconify icon="solar:clock-circle-bold" /> },
    { value: 'students', label: t('details.tabs.students'), icon: <Iconify icon="solar:users-group-rounded-bold" /> },
  ];

  const tabs = useUrlTab('info');
  const editDialog = useBoolean();

  const { branch, loading, error, refetch } = useGetBranch(id);

  if (loading) {
    return <LoadingScreen />;
  }

  if (error || !branch) {
    return (
      <DashboardContent>
        <CustomBreadcrumbs
          heading={t('details.heading')}
          backHref={paths.dashboard.branch.root}
          links={[
            { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
            { name: t('list.title'), href: paths.dashboard.branch.root },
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
        heading={branch.name}
        backHref={paths.dashboard.branch.root}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('list.title'), href: paths.dashboard.branch.root },
          { name: branch.name },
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
          <Avatar
            variant="rounded"
            sx={{ width: 64, height: 64, bgcolor: 'primary.lighter', color: 'primary.main' }}
          >
            <Iconify icon="solar:home-angle-bold-duotone" width={32} />
          </Avatar>

          <Stack sx={{ flex: '1 1 auto' }}>
            <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="h5">{branch.name}</Typography>
              <Label variant="soft" color={branch.isActive ? 'success' : 'default'}>
                {branch.isActive ? t('common:status.active') : t('common:status.inactive')}
              </Label>
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {branch.address || t('details.noAddress')}
              {branch.phone ? ` · ${branch.phone}` : ''}
            </Typography>
          </Stack>
        </Box>
      </Card>

      <Tabs value={tabs.value} onChange={tabs.onChange} sx={{ mb: 3 }}>
        {TABS.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} icon={tab.icon} iconPosition="start" />
        ))}
      </Tabs>

      {tabs.value === 'info' && <BranchDetailsInfo branch={branch} />}
      {tabs.value === 'shifts' && <BranchDetailsShifts branch={branch} onChanged={refetch} />}
      {tabs.value === 'students' && <BranchDetailsStudents branch={branch} />}

      <BranchFormDialog
        open={editDialog.value}
        onClose={editDialog.onFalse}
        currentBranch={branch}
        onSuccess={() => {
          editDialog.onFalse();
          refetch();
        }}
      />
    </DashboardContent>
  );
}

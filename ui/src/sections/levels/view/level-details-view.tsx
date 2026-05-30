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
import { useGetLevel } from 'src/actions/level';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { usePermissions } from 'src/auth/hooks';

import { fNames } from '../utils';
import { LevelFormDialog } from '../level-form-dialog';
import { LevelDetailsInfo } from '../level-details-info';
import { LevelDetailsMembers } from '../level-details-members';

// ----------------------------------------------------------------------

type Props = { id: string };

export function LevelDetailsView({ id }: Props) {
  const { t } = useTranslate(['levels', 'common']);
  const { has } = usePermissions();
  const canEdit = has('UPDATE.LEVEL');

  const tabs = useUrlTab('info');
  const editDialog = useBoolean();

  const { level, loading, error, refetch } = useGetLevel(id);

  const TABS = [
    { value: 'info', label: t('details.tabs.info'), icon: <Iconify icon="solar:notebook-bold-duotone" /> },
    {
      value: 'members',
      label: t('details.tabs.members'),
      icon: <Iconify icon="solar:users-group-rounded-bold" />,
    },
  ];

  if (loading) {
    return <LoadingScreen />;
  }

  if (error || !level) {
    return (
      <DashboardContent>
        <CustomBreadcrumbs
          heading={t('details.heading')}
          backHref={paths.dashboard.level.root}
          links={[
            { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
            { name: t('list.title'), href: paths.dashboard.level.root },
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
        heading={level.name}
        backHref={paths.dashboard.level.root}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('list.title'), href: paths.dashboard.level.root },
          { name: level.name },
        ]}
        action={
          canEdit && (
            <Button
              onClick={editDialog.onTrue}
              variant="contained"
              startIcon={<Iconify icon="solar:pen-bold" />}
            >
              {t('details.editButton')}
            </Button>
          )
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Card sx={{ mb: 3, p: 3 }}>
        <Box sx={{ gap: 2, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
          <Avatar
            variant="rounded"
            sx={{ width: 64, height: 64, bgcolor: 'primary.lighter', color: 'primary.main' }}
          >
            <Iconify icon="solar:users-group-rounded-bold" width={32} />
          </Avatar>

          <Stack sx={{ flex: '1 1 auto' }}>
            <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="h5">{level.name}</Typography>
              <Label variant="soft" color={level.isActive ? 'success' : 'default'}>
                {level.isActive ? t('status.active') : t('status.inactive')}
              </Label>
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {fNames(level.courseIds)}
            </Typography>
          </Stack>
        </Box>
      </Card>

      <Tabs value={tabs.value} onChange={tabs.onChange} sx={{ mb: 3 }}>
        {TABS.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} icon={tab.icon} iconPosition="start" />
        ))}
      </Tabs>

      {tabs.value === 'info' && <LevelDetailsInfo level={level} />}
      {tabs.value === 'members' && <LevelDetailsMembers level={level} onChanged={refetch} />}

      <LevelFormDialog
        open={editDialog.value}
        onClose={editDialog.onFalse}
        currentLevel={level}
        onSuccess={() => {
          editDialog.onFalse();
          refetch();
        }}
      />
    </DashboardContent>
  );
}

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { useUrlTab } from 'src/routes/hooks';

import { fDateTime } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';
import { useGetReportOverview } from 'src/actions/report';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { usePermissions } from 'src/auth/hooks';

import { StaffReportBody } from './staff-report-view';
import { StudentsReportBody } from './students-report-view';
import { BranchesReportBody } from './branches-report-view';
import { KpiTile, useReportRange, ReportRangePicker } from '../report-shell';
import { FinanceReportBody, FinanceReportView } from './finance-report-view';

// ----------------------------------------------------------------------

export function ReportsView() {
  const { roleName, isSuperAdmin } = usePermissions();

  // Owner gets the full tabbed reports; Accountant the finance report; everyone
  // else the role-aware activity overview.
  if (isSuperAdmin) return <OwnerReports />;
  if (roleName === 'Accountant') return <FinanceReportView />;
  return <OverviewPage isTeacher={roleName === 'Teacher'} />;
}

// ----------------------------------------------------------------------

function OverviewPage({ isTeacher }: { isTeacher: boolean }) {
  const { t } = useTranslate(['reports', 'common']);
  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('overview.title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('overview.title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />
      <OverviewBody isTeacher={isTeacher} />
    </DashboardContent>
  );
}

// Owner-only: the activity overview + the detailed Students/Branches/Staff/Finance
// reports as tabs on the one Reports page.
function OwnerReports() {
  const { t } = useTranslate(['reports', 'common']);
  const tabs = useUrlTab('overview');
  const tab = tabs.value;

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('overview.title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('overview.title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Tabs value={tab} onChange={tabs.onChange} sx={{ mb: 3 }}>
        <Tab value="overview" label={t('overview.tabs.overview')} />
        <Tab value="students" label={t('students.title')} />
        <Tab value="branches" label={t('branches.title')} />
        <Tab value="staff" label={t('staff.title')} />
        <Tab value="finance" label={t('finance.title')} />
      </Tabs>

      {tab === 'overview' && <OverviewBody isTeacher={false} />}
      {tab === 'students' && <StudentsReportBody />}
      {tab === 'branches' && <BranchesReportBody />}
      {tab === 'staff' && <StaffReportBody />}
      {tab === 'finance' && <FinanceReportBody />}
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------

function OverviewBody({ isTeacher }: { isTeacher: boolean }) {
  const { t } = useTranslate(['reports', 'common']);
  const range = useReportRange();
  const { data, loading } = useGetReportOverview({ from: range.from, to: range.to });

  return (
    <>
      <ReportRangePicker
        fromValue={range.fromValue}
        toValue={range.toValue}
        setFrom={range.setFrom}
        setTo={range.setTo}
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        {!isTeacher && (
          <KpiTile label={t('overview.totals.totalStudents')} value={data?.totals.totalStudents ?? 0} />
        )}
        <KpiTile
          label={t('overview.totals.lateStudents')}
          value={data?.totals.lateStudents ?? 0}
          color="error.main"
        />
        <KpiTile
          label={t('overview.totals.absents')}
          value={data?.totals.absentsInRange ?? 0}
          color="warning.main"
        />
      </Box>

      {/* Teacher gets totals only; everyone else gets the activity feed. */}
      {!isTeacher && (
        <Card>
          <Typography variant="subtitle1" sx={{ p: 2.5 }}>
            {t('overview.feedTitle')}
          </Typography>
          <Divider sx={{ borderStyle: 'dashed' }} />

          {loading ? (
            <LoadingScreen />
          ) : !data || data.feed.length === 0 ? (
            <EmptyContent title={t('overview.feedEmpty')} sx={{ py: 8 }} />
          ) : (
            <Stack divider={<Divider sx={{ borderStyle: 'dashed' }} />}>
              {data.feed.map((entry) => {
                const verb = t(`actions.${entry.action.replace(/\./g, '_')}`, {
                  defaultValue: entry.action,
                });
                return (
                  <Box key={entry.id} sx={{ p: 2.5, gap: 2, display: 'flex', alignItems: 'center' }}>
                    <Avatar sx={{ width: 36, height: 36, bgcolor: 'background.neutral' }}>
                      <Iconify icon="solar:clock-circle-bold" width={18} />
                    </Avatar>
                    <Box sx={{ flex: '1 1 auto', minWidth: 0 }}>
                      <Typography variant="body2">
                        <Box component="span" sx={{ fontWeight: 'fontWeightSemiBold' }}>
                          {entry.actorName}
                        </Box>
                        {entry.actorRole ? (
                          <Box component="span" sx={{ color: 'text.disabled' }}>
                            {` · ${entry.actorRole}`}
                          </Box>
                        ) : null}
                        {` — ${verb}`}
                        {entry.targetName ? (
                          <Box component="span" sx={{ fontWeight: 'fontWeightSemiBold' }}>
                            {` ${entry.targetName}`}
                          </Box>
                        ) : null}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                        {fDateTime(entry.createdAt)}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Card>
      )}
    </>
  );
}

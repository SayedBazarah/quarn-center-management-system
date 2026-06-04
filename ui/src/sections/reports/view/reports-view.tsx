import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { fDateTime } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';
import { useGetReportOverview } from 'src/actions/report';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { usePermissions } from 'src/auth/hooks';

import { FinanceReportView } from './finance-report-view';
import { KpiTile, useReportRange, ReportRangePicker } from '../report-shell';

// ----------------------------------------------------------------------

export function ReportsView() {
  const { roleName } = usePermissions();

  // Accountant gets the financial report; everyone else the role-aware overview.
  if (roleName === 'Accountant') {
    return <FinanceReportView />;
  }

  return <OverviewReport isTeacher={roleName === 'Teacher'} />;
}

// ----------------------------------------------------------------------

function OverviewReport({ isTeacher }: { isTeacher: boolean }) {
  const { t } = useTranslate(['reports', 'common']);
  const range = useReportRange();
  const { data, loading } = useGetReportOverview({ from: range.from, to: range.to });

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
    </DashboardContent>
  );
}

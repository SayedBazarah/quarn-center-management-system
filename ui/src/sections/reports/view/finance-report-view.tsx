import dayjs from 'dayjs';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableHead from '@mui/material/TableHead';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { fDate } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { useGetFinanceReport } from 'src/actions/report';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { KpiTile, useReportRange, ReportRangePicker } from '../report-shell';

// ----------------------------------------------------------------------

// Standalone wrapper (Accountant) — DashboardContent + breadcrumbs + body.
export function FinanceReportView() {
  const { t } = useTranslate(['reports', 'common']);
  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('finance.title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('groupTitle') },
          { name: t('finance.title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />
      <FinanceReportBody />
    </DashboardContent>
  );
}

// Body only — rendered inside the Owner's tabbed Reports page.
export function FinanceReportBody() {
  const { t } = useTranslate(['reports', 'common']);
  const range = useReportRange();
  const { data, loading } = useGetFinanceReport({ from: range.from, to: range.to });

  const periodLabel = data
    ? dayjs(`${data.currentMonth.period}-01`).format('MMMM YYYY')
    : '';

  return (
    <>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        {t('finance.subtitle')}
      </Typography>

      <ReportRangePicker
        fromValue={range.fromValue}
        toValue={range.toValue}
        setFrom={range.setFrom}
        setTo={range.setTo}
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <KpiTile
          label={t('finance.tiles.today')}
          value={data?.today.total ?? 0}
          color="success.main"
          sublabel={data ? `${data.today.count} payments` : undefined}
        />
        <KpiTile
          label={t('finance.tiles.inRange')}
          value={data?.inRange.total ?? 0}
          color="info.main"
          sublabel={data ? `${data.inRange.count} payments` : undefined}
        />
        <KpiTile
          label={t('finance.tiles.allTime')}
          value={data?.allTime.total ?? 0}
          sublabel={data ? `${data.allTime.count} payments` : undefined}
        />
        <KpiTile
          label={t('finance.tiles.uncollected')}
          value={data?.currentMonth.uncollected ?? 0}
          color="warning.main"
        />
      </Box>

      {loading ? (
        <LoadingScreen />
      ) : !data ? (
        <Card>
          <EmptyContent title={t('common.noData')} sx={{ py: 8 }} />
        </Card>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            }}
          >
            <Card sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ mb: 2 }}>
                {t('finance.currentMonthTitle', { period: periodLabel })}
              </Typography>
              <Box sx={{ display: 'grid', gap: 1.5 }}>
                <DetailRow
                  label={t('finance.currentMonth.billable')}
                  value={data.currentMonth.billableStudents.toLocaleString()}
                />
                <DetailRow
                  label={t('finance.currentMonth.expected')}
                  value={data.currentMonth.expected.toLocaleString()}
                />
                <DetailRow
                  label={t('finance.currentMonth.collected')}
                  value={`${data.currentMonth.collected.toLocaleString()} (${data.currentMonth.collectedCount})`}
                />
                <DetailRow
                  label={t('finance.currentMonth.uncollected')}
                  value={data.currentMonth.uncollected.toLocaleString()}
                />
                <DetailRow
                  label={t('finance.currentMonth.unpaidStudents')}
                  value={data.currentMonth.unpaidStudents.toLocaleString()}
                />
              </Box>
            </Card>

            <Card>
              <Typography variant="subtitle1" sx={{ p: 2.5 }}>
                {t('finance.byTypeTitle')}
              </Typography>
              <Scrollbar>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('finance.columns.type')}</TableCell>
                      <TableCell align="right">{t('finance.columns.count')}</TableCell>
                      <TableCell align="right">{t('finance.columns.amount')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.byType.map((row) => (
                      <TableRow key={row.type} hover>
                        <TableCell>
                          {t(`common:paymentTypes.${row.type}`, { defaultValue: row.type })}
                        </TableCell>
                        <TableCell align="right">{row.count.toLocaleString()}</TableCell>
                        <TableCell align="right">{row.total.toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Scrollbar>
            </Card>
          </Box>

          <Card>
            <Typography variant="subtitle1" sx={{ p: 2.5 }}>
              {t('finance.recentTitle')}
            </Typography>
            <Scrollbar>
              <Table size="small" sx={{ minWidth: 720 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('finance.columns.student')}</TableCell>
                    <TableCell>{t('finance.columns.type')}</TableCell>
                    <TableCell>{t('finance.columns.period')}</TableCell>
                    <TableCell>{t('finance.columns.method')}</TableCell>
                    <TableCell>{t('finance.columns.collectedBy')}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {t('finance.columns.collectedAt')}
                    </TableCell>
                    <TableCell align="right">{t('finance.columns.amount')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.recent.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ color: 'text.disabled' }}>
                        {t('common.noData')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.recent.map((row) => (
                      <TableRow key={row._id} hover>
                        <TableCell>{row.studentName}</TableCell>
                        <TableCell>
                          <Label
                            variant="soft"
                            color={row.type === 'REGISTRATION' ? 'warning' : 'info'}
                          >
                            {t(`common:paymentTypes.${row.type}`, { defaultValue: row.type })}
                          </Label>
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.period ?? '—'}</TableCell>
                        <TableCell>
                          {t(`common:paymentMethods.${row.method}`, { defaultValue: row.method })}
                        </TableCell>
                        <TableCell>{row.collectedBy ?? '—'}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          {fDate(row.collectedAt)}
                        </TableCell>
                        <TableCell align="right">{row.amount.toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Scrollbar>
          </Card>
        </Box>
      )}
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '1fr auto',
        alignItems: 'baseline',
        gap: 2,
      }}
    >
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="subtitle2">{value}</Typography>
    </Box>
  );
}

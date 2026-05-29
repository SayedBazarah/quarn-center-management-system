import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableHead from '@mui/material/TableHead';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { paths } from 'src/routes/paths';

import { fDateTime } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { useGetStaffReport } from 'src/actions/report';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { KpiTile, useReportRange, ReportRangePicker } from '../report-shell';

// ----------------------------------------------------------------------

export function StaffReportView() {
  // `users` ns gives us the permission catalog (details.permissions.names.*)
  // — the same labels rendered on the Permissions tab. The audit log stores
  // each entry's action as its route's @RequirePermissions code (e.g.
  // CREATE.ENROLLMENT), so we can translate them in-place.
  const { t } = useTranslate(['reports', 'common', 'users']);
  const range = useReportRange();
  const { data, loading } = useGetStaffReport({ from: range.from, to: range.to });

  // Scale for the simple "actions per day" inline bar — max-of-range = full width.
  const perDayMax = Math.max(0, ...(data?.perDay.map((d) => d.actions) ?? [0]));

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('staff.title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('groupTitle') },
          { name: t('staff.title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        {t('staff.subtitle')}
      </Typography>

      <ReportRangePicker
        fromValue={range.fromValue}
        toValue={range.toValue}
        setFrom={range.setFrom}
        setTo={range.setTo}
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <KpiTile label={t('staff.tiles.total')} value={data?.totals.users ?? 0} />
        <KpiTile
          label={t('staff.tiles.active')}
          value={data?.totals.active ?? 0}
          color="success.main"
        />
        <KpiTile
          label={t('staff.tiles.inactive')}
          value={data?.totals.inactive ?? 0}
          color="text.disabled"
        />
        <KpiTile
          label={t('staff.tiles.totalActions')}
          value={data?.totals.totalActionsInRange ?? 0}
          color="info.main"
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
          <Card>
            <Typography variant="subtitle1" sx={{ p: 2.5 }}>
              {t('staff.tableTitle')}
            </Typography>
            <Scrollbar>
              <Table size="small" sx={{ minWidth: 720 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('staff.columns.name')}</TableCell>
                    <TableCell>{t('staff.columns.role')}</TableCell>
                    <TableCell>{t('staff.columns.status')}</TableCell>
                    <TableCell>{t('staff.columns.lastLogin')}</TableCell>
                    <TableCell>{t('staff.columns.lastActive')}</TableCell>
                    <TableCell align="right">{t('staff.columns.actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.staff.map((s) => (
                    <TableRow key={s._id} hover>
                      <TableCell>
                        <Box>
                          <Typography variant="subtitle2">{s.name}</Typography>
                          <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                            {s.username}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{s.roleName ?? '—'}</TableCell>
                      <TableCell>
                        <Label variant="soft" color={s.isActive ? 'success' : 'default'}>
                          {s.isActive
                            ? t('common:status.active')
                            : t('common:status.inactive')}
                        </Label>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {s.lastLoginAt ? fDateTime(s.lastLoginAt) : t('staff.never')}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {s.lastActiveAt ? fDateTime(s.lastActiveAt) : t('staff.never')}
                      </TableCell>
                      <TableCell align="right">
                        {s.actionsInRange.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Scrollbar>
          </Card>

          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            }}
          >
            <Card>
              <Typography variant="subtitle1" sx={{ p: 2.5 }}>
                {t('staff.topActionsTitle')}
              </Typography>
              <Scrollbar>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('staff.columns.action')}</TableCell>
                      <TableCell align="right">{t('staff.columns.count')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.topActions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={2} align="center" sx={{ color: 'text.disabled' }}>
                          {t('common.noData')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.topActions.map((row) => (
                        <TableRow key={row.action} hover>
                          <TableCell>
                            {t(`users:details.permissions.names.${row.action}`, {
                              defaultValue: row.action,
                            })}
                          </TableCell>
                          <TableCell align="right">{row.count.toLocaleString()}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Scrollbar>
            </Card>

            <Card>
              <Typography variant="subtitle1" sx={{ p: 2.5 }}>
                {t('staff.perDayTitle')}
              </Typography>
              <Box sx={{ p: 2.5, pt: 0 }}>
                {data.perDay.length === 0 ? (
                  <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                    {t('common.noData')}
                  </Typography>
                ) : (
                  data.perDay.map((row) => (
                    <Box key={row.date} sx={{ mb: 1 }}>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          mb: 0.5,
                          typography: 'caption',
                          color: 'text.secondary',
                        }}
                      >
                        <span>{row.date}</span>
                        <span>{row.actions.toLocaleString()}</span>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={perDayMax ? (row.actions / perDayMax) * 100 : 0}
                      />
                    </Box>
                  ))
                )}
              </Box>
            </Card>
          </Box>
        </Box>
      )}
    </DashboardContent>
  );
}

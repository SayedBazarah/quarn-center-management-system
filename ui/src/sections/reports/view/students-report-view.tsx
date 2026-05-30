import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableHead from '@mui/material/TableHead';
import TableCell from '@mui/material/TableCell';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';

import { paths } from 'src/routes/paths';

import { useTranslate } from 'src/locales';
import { useGetBranches } from 'src/actions/branch';
import { DashboardContent } from 'src/layouts/dashboard';
import { useGetStudentsReport } from 'src/actions/report';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { getStatusColor, useStudentStatus } from '../../students/utils';
import { KpiTile, useReportRange, ReportRangePicker } from '../report-shell';

// ----------------------------------------------------------------------

export function StudentsReportView() {
  const { t } = useTranslate(['reports', 'common']);
  const { getLabel: getStatusLabel } = useStudentStatus();
  const range = useReportRange();
  const [branchId, setBranchId] = useState<string>('');
  const { branches } = useGetBranches();
  const { data, loading } = useGetStudentsReport({
    from: range.from,
    to: range.to,
    branchId: branchId || undefined,
  });

  const activeCount = data?.byStatus.find((s) => s.status === 'ACTIVE')?.count ?? 0;

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('students.title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('groupTitle') },
          { name: t('students.title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        {t('students.subtitle')}
      </Typography>

      <ReportRangePicker
        fromValue={range.fromValue}
        toValue={range.toValue}
        setFrom={range.setFrom}
        setTo={range.setTo}
        extra={
          <FormControl sx={{ minWidth: 220 }}>
            <InputLabel id="branch-filter">{t('students.branchColumn')}</InputLabel>
            <Select
              labelId="branch-filter"
              label={t('students.branchColumn')}
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
            >
              <MenuItem value="">
                <em>{t('students.allBranches')}</em>
              </MenuItem>
              {branches.map((branch) => (
                <MenuItem key={branch._id} value={branch._id}>
                  {branch.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        }
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <KpiTile label={t('students.tiles.total')} value={data?.total ?? 0} />
        <KpiTile
          label={t('students.tiles.newInRange')}
          value={data?.newInRange ?? 0}
          color="info.main"
        />
        <KpiTile
          label={t('students.tiles.reviewedInRange')}
          value={data?.reviewedInRange ?? 0}
          color="warning.main"
        />
        <KpiTile label={t('students.tiles.active')} value={activeCount} color="success.main" />
      </Box>

      <Typography variant="subtitle1" sx={{ mb: 1.5 }}>
        {t('students.enrollmentsTitle')}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <KpiTile
          label={t('students.enrollmentTiles.total')}
          value={data?.enrollments.total ?? 0}
        />
        <KpiTile
          label={t('students.enrollmentTiles.pending')}
          value={data?.enrollments.pending ?? 0}
          color="warning.main"
        />
        <KpiTile
          label={t('students.enrollmentTiles.newInRange')}
          value={data?.enrollments.newInRange ?? 0}
          color="success.main"
        />
        <KpiTile
          label={t('students.enrollmentTiles.updatedInRange')}
          value={data?.enrollments.updatedInRange ?? 0}
          color="info.main"
        />
      </Box>

      {loading ? (
        <LoadingScreen />
      ) : !data || (data.byBranch.length === 0 && data.byStatus.length === 0) ? (
        <Card>
          <EmptyContent title={t('common.noData')} sx={{ py: 8 }} />
        </Card>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gap: 3,
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          }}
        >
          <Card>
            <Typography variant="subtitle1" sx={{ p: 2.5 }}>
              {t('students.byBranchTitle')}
            </Typography>
            <Scrollbar>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t('students.branchColumn')}</TableCell>
                    <TableCell align="right">{t('students.countColumn')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.byBranch.map((row) => (
                    <TableRow key={row.branchId} hover>
                      <TableCell>{row.name}</TableCell>
                      <TableCell align="right">{row.count.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Scrollbar>
          </Card>

          <Card>
            <Typography variant="subtitle1" sx={{ p: 2.5 }}>
              {t('students.byStatusTitle')}
            </Typography>
            <Scrollbar>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t('students.statusColumn')}</TableCell>
                    <TableCell align="right">{t('students.countColumn')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.byStatus.map((row) => (
                    <TableRow key={row.status} hover>
                      <TableCell>
                        <Label variant="soft" color={getStatusColor(row.status as any)}>
                          {getStatusLabel(row.status as any)}
                        </Label>
                      </TableCell>
                      <TableCell align="right">{row.count.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Scrollbar>
          </Card>
        </Box>
      )}

      {data && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="subtitle1" sx={{ mb: 1.5 }}>
            {t('students.lateTitle')}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            }}
          >
            <Card>
              <Typography variant="subtitle2" sx={{ p: 2.5, pb: 1.5, color: 'text.secondary' }}>
                {t('students.lateByBranchTitle')}
              </Typography>
              {data.late.byBranch.length === 0 ? (
                <Box sx={{ p: 2.5, pt: 0 }}>
                  <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                    {t('students.lateNone')}
                  </Typography>
                </Box>
              ) : (
                <Scrollbar>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>{t('students.branchColumn')}</TableCell>
                        <TableCell align="right">{t('students.countColumn')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.late.byBranch.map((row) => (
                        <TableRow key={row.branchId} hover>
                          <TableCell>{row.name}</TableCell>
                          <TableCell align="right">
                            <Label variant="soft" color="warning">
                              {row.count.toLocaleString()}
                            </Label>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Scrollbar>
              )}
            </Card>

            <Card>
              <Typography variant="subtitle2" sx={{ p: 2.5, pb: 1.5, color: 'text.secondary' }}>
                {t('students.lateByShiftTitle')}
              </Typography>
              {data.late.byShift.length === 0 ? (
                <Box sx={{ p: 2.5, pt: 0 }}>
                  <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                    {t('students.lateNone')}
                  </Typography>
                </Box>
              ) : (
                <Scrollbar>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>{t('students.shiftColumn')}</TableCell>
                        <TableCell>{t('students.branchColumn')}</TableCell>
                        <TableCell align="right">{t('students.countColumn')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.late.byShift.map((row) => (
                        <TableRow key={row.shiftId} hover>
                          <TableCell>{row.shiftName}</TableCell>
                          <TableCell sx={{ color: 'text.secondary' }}>{row.branchName}</TableCell>
                          <TableCell align="right">
                            <Label variant="soft" color="warning">
                              {row.count.toLocaleString()}
                            </Label>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Scrollbar>
              )}
            </Card>
          </Box>
        </Box>
      )}
    </DashboardContent>
  );
}

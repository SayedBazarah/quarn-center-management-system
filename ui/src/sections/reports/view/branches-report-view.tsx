import { useMemo, useState } from 'react';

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
import { useGetBranchesReport } from 'src/actions/report';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { KpiTile, useReportRange, ReportRangePicker } from '../report-shell';

// ----------------------------------------------------------------------

export function BranchesReportView() {
  const { t } = useTranslate(['reports', 'common']);
  const range = useReportRange();
  const [branchId, setBranchId] = useState<string>('');
  const [shiftId, setShiftId] = useState<string>('');
  const { branches: branchOptions } = useGetBranches();

  // Shifts are per-branch — when a branch is selected, show only its shifts;
  // otherwise list every shift with its branch name as a suffix to disambiguate.
  const shiftOptions = useMemo(() => {
    const all = branchOptions.flatMap((branch) =>
      (branch.shifts ?? []).map((shift) => ({
        _id: shift._id,
        branchId: branch._id,
        branchName: branch.name,
        name: shift.name,
      })),
    );
    return branchId ? all.filter((s) => s.branchId === branchId) : all;
  }, [branchOptions, branchId]);

  const { data, loading } = useGetBranchesReport({
    from: range.from,
    to: range.to,
    branchId: branchId || undefined,
    shiftId: shiftId || undefined,
  });

  const rows = data?.branches ?? [];
  const totals = rows.reduce(
    (acc, r) => ({
      students: acc.students + r.totalStudents,
      todayAbsent: acc.todayAbsent + r.todayAbsent,
      newInRange: acc.newInRange + r.newStudentsInRange,
      changes: acc.changes + r.changesInRange,
    }),
    { students: 0, todayAbsent: 0, newInRange: 0, changes: 0 },
  );

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('branches.title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('groupTitle') },
          { name: t('branches.title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        {t('branches.subtitle')}
      </Typography>

      <ReportRangePicker
        fromValue={range.fromValue}
        toValue={range.toValue}
        setFrom={range.setFrom}
        setTo={range.setTo}
        extra={
          <>
            <FormControl sx={{ minWidth: 220 }}>
              <InputLabel id="branches-branch-filter">{t('students.branchColumn')}</InputLabel>
              <Select
                labelId="branches-branch-filter"
                label={t('students.branchColumn')}
                value={branchId}
                onChange={(event) => {
                  setBranchId(event.target.value);
                  // Clear an incompatible shift selection in the same tick.
                  setShiftId('');
                }}
              >
                <MenuItem value="">
                  <em>{t('students.allBranches')}</em>
                </MenuItem>
                {branchOptions.map((branch) => (
                  <MenuItem key={branch._id} value={branch._id}>
                    {branch.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl sx={{ minWidth: 220 }}>
              <InputLabel id="branches-shift-filter">{t('students.shiftColumn')}</InputLabel>
              <Select
                labelId="branches-shift-filter"
                label={t('students.shiftColumn')}
                value={shiftId}
                onChange={(event) => setShiftId(event.target.value)}
              >
                <MenuItem value="">
                  <em>{t('branches.allShifts')}</em>
                </MenuItem>
                {shiftOptions.map((shift) => (
                  <MenuItem key={shift._id} value={shift._id}>
                    {branchId ? shift.name : `${shift.name} — ${shift.branchName}`}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </>
        }
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <KpiTile label={t('branches.tiles.branches')} value={rows.length} />
        <KpiTile label={t('branches.tiles.students')} value={totals.students} />
        <KpiTile
          label={t('branches.tiles.todayAbsent')}
          value={totals.todayAbsent}
          color="warning.main"
          sublabel={data?.today ? t('branches.todayHint', { date: data.today }) : undefined}
        />
        <KpiTile
          label={t('branches.tiles.newInRange')}
          value={totals.newInRange}
          color="info.main"
        />
        <KpiTile
          label={t('branches.tiles.changesInRange')}
          value={totals.changes}
          color="primary.main"
        />
      </Box>

      {loading ? (
        <LoadingScreen />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyContent title={t('branches.empty')} sx={{ py: 8 }} />
        </Card>
      ) : (
        <Card>
          <Box
            sx={{
              p: 2.5,
              pb: 1.5,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1,
              alignItems: 'baseline',
              justifyContent: 'space-between',
            }}
          >
            <Typography variant="subtitle1">{t('branches.tableTitle')}</Typography>
            {data && (
              <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                {t('branches.monthHint', { period: data.currentMonth })}
              </Typography>
            )}
          </Box>

          <Scrollbar>
            <Table size="small" sx={{ minWidth: 1100 }}>
              <TableHead>
                <TableRow>
                  <TableCell>{t('branches.columns.branch')}</TableCell>
                  <TableCell align="right">{t('branches.columns.total')}</TableCell>
                  <TableCell align="right">{t('branches.columns.active')}</TableCell>
                  <TableCell align="right">{t('branches.columns.pending')}</TableCell>
                  <TableCell align="right">{t('branches.columns.late')}</TableCell>
                  <TableCell align="right">{t('branches.columns.fired')}</TableCell>
                  <TableCell align="right">{t('branches.columns.todayAbsent')}</TableCell>
                  <TableCell align="right">{t('branches.columns.new')}</TableCell>
                  <TableCell align="right">{t('branches.columns.changes')}</TableCell>
                  <TableCell align="right">{t('branches.columns.staff')}</TableCell>
                  <TableCell align="right">{t('branches.columns.shifts')}</TableCell>
                  <TableCell align="right">{t('branches.columns.thisMonth')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.branchId} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{row.branchName}</TableCell>
                    <TableCell align="right">{row.totalStudents.toLocaleString()}</TableCell>
                    <TableCell align="right">
                      <Label variant="soft" color="success">
                        {row.activeStudents.toLocaleString()}
                      </Label>
                    </TableCell>
                    <TableCell align="right">
                      {row.pendingStudents > 0 ? (
                        <Label variant="soft" color="warning">
                          {row.pendingStudents.toLocaleString()}
                        </Label>
                      ) : (
                        row.pendingStudents.toLocaleString()
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {row.lateStudents > 0 ? (
                        <Label variant="soft" color="warning">
                          {row.lateStudents.toLocaleString()}
                        </Label>
                      ) : (
                        row.lateStudents.toLocaleString()
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {row.firedStudents > 0 ? (
                        <Label variant="soft" color="error">
                          {row.firedStudents.toLocaleString()}
                        </Label>
                      ) : (
                        row.firedStudents.toLocaleString()
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {row.todayAbsent > 0 ? (
                        <Label variant="soft" color="warning">
                          {row.todayAbsent.toLocaleString()}
                        </Label>
                      ) : (
                        row.todayAbsent.toLocaleString()
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {row.newStudentsInRange > 0 ? (
                        <Label variant="soft" color="info">
                          {row.newStudentsInRange.toLocaleString()}
                        </Label>
                      ) : (
                        row.newStudentsInRange.toLocaleString()
                      )}
                    </TableCell>
                    <TableCell align="right">{row.changesInRange.toLocaleString()}</TableCell>
                    <TableCell align="right" sx={{ color: 'text.secondary' }}>
                      {row.staffCount.toLocaleString()}
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'text.secondary' }}>
                      {row.shiftCount.toLocaleString()}
                    </TableCell>
                    <TableCell align="right">
                      <Box
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'baseline',
                          gap: 0.75,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 600,
                            color:
                              row.thisMonthUncollected > 0 ? 'warning.main' : 'success.main',
                          }}
                        >
                          {row.thisMonthCollected.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                          / {row.thisMonthExpected.toLocaleString()}
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Scrollbar>
        </Card>
      )}
    </DashboardContent>
  );
}

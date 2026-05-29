import type { ISubscriptionRow } from 'src/types/payment';
import type { TableHeadCellProps } from 'src/components/table';

import dayjs from 'dayjs';
import { varAlpha } from 'minimal-shared/utils';
import { useBoolean } from 'minimal-shared/hooks';
import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Table from '@mui/material/Table';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import TableBody from '@mui/material/TableBody';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import InputAdornment from '@mui/material/InputAdornment';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { paths } from 'src/routes/paths';
import { useUrlTab } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { useGetBranches } from 'src/actions/branch';
import { DashboardContent } from 'src/layouts/dashboard';
import { deletePayment, useGetSubscriptionStatus } from 'src/actions/payment';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import {
  useTable,
  rowInPage,
  TableNoData,
  TableSkeleton,
  TableHeadCustom,
  TablePaginationCustom,
} from 'src/components/table';

import { usePermissions } from 'src/auth/hooks';

import { SubscriptionTableRow } from '../subscription-table-row';
import { SubscriptionCollectDialog } from '../subscription-collect-dialog';

// ----------------------------------------------------------------------

function SummaryItem({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Card sx={{ p: 2.5, flex: '1 1 0', minWidth: 160 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="h4" sx={{ mt: 0.5, color }}>
        {value}
      </Typography>
    </Card>
  );
}

// ----------------------------------------------------------------------

export function SubscriptionsListView() {
  const { t } = useTranslate(['subscriptions', 'common']);

  const STATUS_TABS = [
    { value: 'all', label: t('list.tabs.all') },
    { value: 'unpaid', label: t('list.tabs.unpaid') },
    { value: 'paid', label: t('list.tabs.paid') },
  ];

  const TABLE_HEAD: TableHeadCellProps[] = [
    { id: 'name', label: t('list.columns.student') },
    { id: 'branch', label: t('list.columns.branch'), width: 160 },
    { id: 'shift', label: t('list.columns.shift'), width: 140 },
    { id: 'amount', label: t('list.columns.amount'), width: 110 },
    { id: 'status', label: t('list.columns.status'), width: 110 },
    { id: 'collectedBy', label: t('list.columns.collectedBy'), width: 160 },
    { id: '', width: 120 },
  ];

  const table = useTable({ defaultRowsPerPage: 10 });

  const collectDialog = useBoolean();
  const [selectedRow, setSelectedRow] = useState<ISubscriptionRow | null>(null);

  const [month, setMonth] = useState<dayjs.Dayjs>(dayjs());
  const [branch, setBranch] = useState('all');
  const statusTab = useUrlTab('all');
  const statusFilter = statusTab.value;
  const [search, setSearch] = useState('');

  const period = month.format('YYYY-MM');

  const { branches } = useGetBranches();
  const { has } = usePermissions();
  const canCollect = has('COLLECT.SUBSCRIPTION');

  const { status, loading, error, refetch } = useGetSubscriptionStatus({ period, branchId: branch });

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const summary = status?.summary;
  const rows = useMemo(() => status?.rows ?? [], [status]);

  const dataFiltered = useMemo(() => {
    let data = rows;
    if (statusFilter === 'paid') data = data.filter((row) => row.paid);
    if (statusFilter === 'unpaid') data = data.filter((row) => !row.paid);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      data = data.filter(
        (row) =>
          row.student.name.toLowerCase().includes(q) ||
          (row.student.phone ?? '').toLowerCase().includes(q)
      );
    }
    return data;
  }, [rows, statusFilter, search]);

  const dataInPage = rowInPage(dataFiltered, table.page, table.rowsPerPage);

  const notFound = !dataFiltered.length && !loading;

  const handleOpenCollect = (row: ISubscriptionRow) => {
    setSelectedRow(row);
    collectDialog.onTrue();
  };

  const handleUndo = async (row: ISubscriptionRow) => {
    if (!row.payment) return;
    try {
      await deletePayment(row.payment._id);
      toast.success('Payment removed');
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove payment');
    }
  };

  const monthLabel = month.format('MMMM YYYY');

  return (
    <>
      <DashboardContent>
        <CustomBreadcrumbs
          heading={t('list.title')}
          links={[
            { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
            { name: t('list.title') },
          ]}
          sx={{ mb: { xs: 3, md: 5 } }}
        />

        {/* Filters */}
        <Box
          sx={{
            mb: 3,
            gap: 2,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <DatePicker
            label={t('list.toolbar.month')}
            views={['year', 'month']}
            openTo="month"
            value={month}
            onChange={(value) => {
              if (value) {
                setMonth(value);
                table.onResetPage();
              }
            }}
            slotProps={{ textField: { sx: { width: 180 } } }}
          />

          <FormControl sx={{ width: 220 }}>
            <InputLabel id="sub-branch-label">{t('list.toolbar.branch')}</InputLabel>
            <Select
              labelId="sub-branch-label"
              label={t('list.toolbar.branch')}
              value={branch}
              onChange={(event) => {
                setBranch(event.target.value);
                table.onResetPage();
              }}
            >
              <MenuItem value="all">{t('list.toolbar.allBranches')}</MenuItem>
              {branches.map((b) => (
                <MenuItem key={b.id} value={b.id}>
                  {b.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              table.onResetPage();
            }}
            placeholder={t('list.toolbar.search')}
            sx={{ flex: '1 1 240px' }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>

        {/* Summary */}
        <Box sx={{ mb: 3, gap: 2, display: 'flex', flexWrap: 'wrap' }}>
          <SummaryItem
            label={`${t('list.summary.totalStudents')} · ${monthLabel}`}
            value={String(summary?.students ?? 0)}
          />
          <SummaryItem
            label={t('common:status.paid')}
            value={String(summary?.paid ?? 0)}
            color="success.main"
          />
          <SummaryItem
            label={t('list.summary.unpaid')}
            value={String(summary?.unpaid ?? 0)}
            color="warning.main"
          />
          <SummaryItem
            label={t('list.summary.collected')}
            value={`${(summary?.collected ?? 0).toLocaleString()} / ${(summary?.expected ?? 0).toLocaleString()}`}
          />
        </Box>

        <Card>
          <Tabs
            value={statusFilter}
            onChange={(_, value) => {
              statusTab.setValue(value);
              table.onResetPage();
            }}
            sx={[
              (theme) => ({
                px: { md: 2.5 },
                boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
              }),
            ]}
          >
            {STATUS_TABS.map((tab) => {
              const count =
                tab.value === 'paid'
                  ? (summary?.paid ?? 0)
                  : tab.value === 'unpaid'
                    ? (summary?.unpaid ?? 0)
                    : (summary?.students ?? 0);
              return (
                <Tab
                  key={tab.value}
                  iconPosition="end"
                  value={tab.value}
                  label={tab.label}
                  icon={
                    <Label
                      variant={(tab.value === statusFilter && 'filled') || 'soft'}
                      color={
                        tab.value === 'paid'
                          ? 'success'
                          : tab.value === 'unpaid'
                            ? 'warning'
                            : 'default'
                      }
                    >
                      {count}
                    </Label>
                  }
                />
              );
            })}
          </Tabs>

          <Box sx={{ position: 'relative' }}>
            <Scrollbar>
              <Table size={table.dense ? 'small' : 'medium'} sx={{ minWidth: 960 }}>
                <TableHeadCustom headCells={TABLE_HEAD} />

                <TableBody>
                  {loading ? (
                    <TableSkeleton rowCount={table.rowsPerPage} cellCount={TABLE_HEAD.length} />
                  ) : (
                    dataInPage.map((row) => (
                      <SubscriptionTableRow
                        key={row.student._id}
                        row={row}
                        canCollect={canCollect}
                        detailsHref={paths.dashboard.student.details(row.student._id)}
                        onCollect={() => handleOpenCollect(row)}
                        onUndo={() => handleUndo(row)}
                      />
                    ))
                  )}

                  <TableNoData notFound={notFound} />
                </TableBody>
              </Table>
            </Scrollbar>
          </Box>

          <TablePaginationCustom
            page={table.page}
            dense={table.dense}
            count={dataFiltered.length}
            rowsPerPage={table.rowsPerPage}
            onPageChange={table.onChangePage}
            onChangeDense={table.onChangeDense}
            onRowsPerPageChange={table.onChangeRowsPerPage}
          />
        </Card>
      </DashboardContent>

      {selectedRow && (
        <SubscriptionCollectDialog
          open={collectDialog.value}
          onClose={collectDialog.onFalse}
          studentId={selectedRow.student._id}
          studentName={selectedRow.student.name}
          period={period}
          fee={selectedRow.fee}
          onSuccess={() => {
            collectDialog.onFalse();
            refetch();
          }}
        />
      )}
    </>
  );
}

import type { TableHeadCellProps } from 'src/components/table';
import type { IUserItem, IUserTableFilters } from 'src/types/user';

import { Trans } from 'react-i18next';
import { varAlpha } from 'minimal-shared/utils';
import { useBoolean, useSetState } from 'minimal-shared/hooks';
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableBody from '@mui/material/TableBody';
import IconButton from '@mui/material/IconButton';

import { paths } from 'src/routes/paths';
import { useUrlTab } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';
import { deleteUser, useGetUsers } from 'src/actions/user';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import {
  useTable,
  emptyRows,
  rowInPage,
  TableNoData,
  getComparator,
  TableSkeleton,
  TableEmptyRows,
  TableHeadCustom,
  TableSelectedAction,
  TablePaginationCustom,
} from 'src/components/table';

import { UserTableRow } from '../user-table-row';
import { UserFormDialog } from '../user-form-dialog';
import { UserTableToolbar } from '../user-table-toolbar';

// ----------------------------------------------------------------------

export function UsersListView() {
  const { t } = useTranslate(['users', 'common']);

  const STATUS_OPTIONS = [
    { value: 'all', label: t('common:tabs.all') },
    { value: 'active', label: t('common:tabs.active') },
    { value: 'inactive', label: t('common:tabs.inactive') },
  ];

  const TABLE_HEAD: TableHeadCellProps[] = [
    { id: 'name', label: t('list.columns.name') },
    { id: 'contact', label: t('list.columns.contact'), width: 220 },
    { id: 'role', label: t('list.columns.role'), width: 140 },
    { id: 'branches', label: t('list.columns.branches'), width: 220 },
    { id: 'status', label: t('list.columns.status'), width: 110 },
    { id: '', width: 100 },
  ];

  const table = useTable();

  const confirmDialog = useBoolean();
  const createDialog = useBoolean();

  const { users, loading, error, refetch } = useGetUsers();

  const [tableData, setTableData] = useState<IUserItem[]>([]);

  useEffect(() => {
    setTableData(users);
  }, [users]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const statusTab = useUrlTab('all');
  const filters = useSetState<IUserTableFilters>({ name: '', role: 'all', status: 'all' });
  // URL is the source of truth for the status tab so a refresh keeps the
  // user on the same Active/Inactive view — filters.state.status is unused.
  const currentFilters: IUserTableFilters = { ...filters.state, status: statusTab.value };

  // Role filter options derived from the loaded data.
  const roleOptions = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => {
      if (u.roleId?._id) map.set(u.roleId._id, u.roleId.name);
    });
    return [...map.entries()].map(([value, label]) => ({ value, label }));
  }, [users]);

  const dataFiltered = applyFilter({
    inputData: tableData,
    comparator: getComparator(table.order, table.orderBy),
    filters: currentFilters,
  });

  const dataInPage = rowInPage(dataFiltered, table.page, table.rowsPerPage);

  const notFound = !dataFiltered.length && !loading;

  const handleDeleteRow = useCallback(
    async (id: string) => {
      try {
        await deleteUser(id);
        setTableData((prev) => prev.filter((row) => row.id !== id));
        table.onUpdatePageDeleteRow(dataInPage.length);
        toast.success(t('common:delete.success'));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('common:delete.failed'));
      }
    },
    [dataInPage.length, table, t]
  );

  const handleDeleteRows = useCallback(async () => {
    try {
      await Promise.all(table.selected.map((id) => deleteUser(id)));
      setTableData((prev) => prev.filter((row) => !table.selected.includes(row.id)));
      table.onUpdatePageDeleteRows(dataInPage.length, dataFiltered.length);
      toast.success(t('common:delete.success'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common:delete.failed'));
    }
  }, [dataFiltered.length, dataInPage.length, table, t]);

  const handleFilterStatus = useCallback(
    (_event: React.SyntheticEvent, newValue: string) => {
      table.onResetPage();
      statusTab.setValue(newValue);
    },
    [statusTab, table]
  );

  const renderConfirmDialog = () => (
    <ConfirmDialog
      open={confirmDialog.value}
      onClose={confirmDialog.onFalse}
      title={t('common:delete.title')}
      content={
        <Trans
          i18nKey="delete.confirmBulkUsers"
          ns="common"
          values={{ count: table.selected.length }}
          components={{ strong: <strong /> }}
        />
      }
      action={
        <Button
          variant="contained"
          color="error"
          onClick={() => {
            handleDeleteRows();
            confirmDialog.onFalse();
          }}
        >
          {t('common:actions.delete')}
        </Button>
      }
    />
  );

  return (
    <>
      <DashboardContent>
        <CustomBreadcrumbs
          heading={t('list.title')}
          links={[
            { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
            { name: t('list.title') },
          ]}
          action={
            <Button
              onClick={createDialog.onTrue}
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
            >
              {t('list.newButton')}
            </Button>
          }
          sx={{ mb: { xs: 3, md: 5 } }}
        />

        <Card>
          <Tabs
            value={currentFilters.status}
            onChange={handleFilterStatus}
            sx={[
              (theme) => ({
                px: { md: 2.5 },
                boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
              }),
            ]}
          >
            {STATUS_OPTIONS.map((tab) => {
              const count =
                tab.value === 'all'
                  ? users.length
                  : users.filter((u) => (tab.value === 'active' ? u.isActive : !u.isActive)).length;
              return (
                <Tab
                  key={tab.value}
                  iconPosition="end"
                  value={tab.value}
                  label={tab.label}
                  icon={
                    <Label
                      variant={(tab.value === currentFilters.status && 'filled') || 'soft'}
                      color={
                        (tab.value === 'active' && 'success') ||
                        (tab.value === 'inactive' && 'default') ||
                        'info'
                      }
                    >
                      {count}
                    </Label>
                  }
                />
              );
            })}
          </Tabs>

          <UserTableToolbar
            filters={filters}
            onResetPage={table.onResetPage}
            options={{ roles: roleOptions }}
          />

          <Box sx={{ position: 'relative' }}>
            <TableSelectedAction
              dense={table.dense}
              numSelected={table.selected.length}
              rowCount={dataFiltered.length}
              onSelectAllRows={(checked) =>
                table.onSelectAllRows(
                  checked,
                  dataFiltered.map((row) => row.id)
                )
              }
              action={
                <Tooltip title={t('common:actions.delete')}>
                  <IconButton color="primary" onClick={confirmDialog.onTrue}>
                    <Iconify icon="solar:trash-bin-trash-bold" />
                  </IconButton>
                </Tooltip>
              }
            />

            <Scrollbar>
              <Table size={table.dense ? 'small' : 'medium'} sx={{ minWidth: 960 }}>
                <TableHeadCustom
                  order={table.order}
                  orderBy={table.orderBy}
                  headCells={TABLE_HEAD}
                  rowCount={dataFiltered.length}
                  numSelected={table.selected.length}
                  onSort={table.onSort}
                  onSelectAllRows={(checked) =>
                    table.onSelectAllRows(
                      checked,
                      dataFiltered.map((row) => row.id)
                    )
                  }
                />

                <TableBody>
                  {loading ? (
                    <TableSkeleton rowCount={table.rowsPerPage} cellCount={TABLE_HEAD.length} />
                  ) : (
                    dataFiltered
                      .slice(
                        table.page * table.rowsPerPage,
                        table.page * table.rowsPerPage + table.rowsPerPage
                      )
                      .map((row) => (
                        <UserTableRow
                          key={row.id}
                          row={row}
                          selected={table.selected.includes(row.id)}
                          onSelectRow={() => table.onSelectRow(row.id)}
                          onDeleteRow={() => handleDeleteRow(row.id)}
                          detailsHref={paths.dashboard.user.details(row.id)}
                        />
                      ))
                  )}

                  <TableEmptyRows
                    height={table.dense ? 56 : 56 + 20}
                    emptyRows={emptyRows(table.page, table.rowsPerPage, dataFiltered.length)}
                  />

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

      <UserFormDialog
        open={createDialog.value}
        onClose={createDialog.onFalse}
        onSuccess={() => {
          createDialog.onFalse();
          refetch();
        }}
      />

      {renderConfirmDialog()}
    </>
  );
}

// ----------------------------------------------------------------------

type ApplyFilterProps = {
  inputData: IUserItem[];
  filters: IUserTableFilters;
  comparator: (a: any, b: any) => number;
};

function applyFilter({ inputData, comparator, filters }: ApplyFilterProps) {
  const { name, role, status } = filters;

  const stabilizedThis = inputData.map((el, index) => [el, index] as const);

  stabilizedThis.sort((a, b) => {
    const order = comparator(a[0], b[0]);
    if (order !== 0) return order;
    return a[1] - b[1];
  });

  let data = stabilizedThis.map((el) => el[0]);

  if (name) {
    const query = name.toLowerCase();
    data = data.filter(
      (user) =>
        user.name.toLowerCase().includes(query) ||
        user.username.toLowerCase().includes(query) ||
        (user.email ?? '').toLowerCase().includes(query)
    );
  }

  if (role !== 'all') {
    data = data.filter((user) => user.roleId?._id === role);
  }

  if (status !== 'all') {
    data = data.filter((user) => (status === 'active' ? user.isActive : !user.isActive));
  }

  return data;
}

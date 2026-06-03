import type { TableHeadCellProps } from 'src/components/table';
import type { ICourseItem, ICourseTableFilters } from 'src/types/course';

import { Trans } from 'react-i18next';
import { varAlpha } from 'minimal-shared/utils';
import { useState, useEffect, useCallback } from 'react';
import { useBoolean, useSetState } from 'minimal-shared/hooks';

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
import { deleteCourse, useGetCourses } from 'src/actions/course';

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

import { CourseTableRow } from '../course-table-row';
import { CourseFormDialog } from '../course-form-dialog';
import { CourseTableToolbar } from '../course-table-toolbar';

// ----------------------------------------------------------------------

export function CoursesListView() {
  const { t } = useTranslate(['courses', 'common']);

  const STATUS_OPTIONS = [
    { value: 'all', label: t('common:tabs.all') },
    { value: 'active', label: t('common:tabs.active') },
    { value: 'inactive', label: t('common:tabs.inactive') },
  ];

  const TABLE_HEAD: TableHeadCellProps[] = [
    { id: 'name', label: t('list.columns.course') },
    { id: 'isLevel', label: t('list.columns.type'), width: 120 },
    { id: 'duration', label: t('list.columns.duration'), width: 160 },
    { id: 'price', label: t('list.columns.price'), width: 160 },
    { id: 'order', label: t('list.columns.order'), width: 100 },
    { id: 'status', label: t('list.columns.status'), width: 110 },
    { id: '', width: 100 },
  ];

  const table = useTable({ defaultOrderBy: 'order', defaultOrder: 'asc' });

  const confirmDialog = useBoolean();
  const createDialog = useBoolean();

  const { courses, loading, error, refetch } = useGetCourses();

  const [tableData, setTableData] = useState<ICourseItem[]>([]);

  useEffect(() => {
    setTableData(courses);
  }, [courses]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const statusTab = useUrlTab('all');
  const filters = useSetState<ICourseTableFilters>({ name: '', status: 'all', type: 'all' });
  // URL is the source of truth for the status tab; filters.state.status unused.
  const currentFilters: ICourseTableFilters = { ...filters.state, status: statusTab.value };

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
        await deleteCourse(id);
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
      await Promise.all(table.selected.map((id) => deleteCourse(id)));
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
          i18nKey="delete.confirmBulkCourses"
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
                  ? courses.length
                  : courses.filter((c) => (tab.value === 'active' ? c.isActive : !c.isActive)).length;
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

          <CourseTableToolbar filters={filters} onResetPage={table.onResetPage} />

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
              <Table size={table.dense ? 'small' : 'medium'} sx={{ minWidth: 720 }}>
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
                        <CourseTableRow
                          key={row.id}
                          row={row}
                          selected={table.selected.includes(row.id)}
                          onSelectRow={() => table.onSelectRow(row.id)}
                          onDeleteRow={() => handleDeleteRow(row.id)}
                          detailsHref={paths.dashboard.course.details(row.id)}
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

      <CourseFormDialog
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
  inputData: ICourseItem[];
  filters: ICourseTableFilters;
  comparator: (a: any, b: any) => number;
};

function applyFilter({ inputData, comparator, filters }: ApplyFilterProps) {
  const { name, status, type } = filters;

  const stabilizedThis = inputData.map((el, index) => [el, index] as const);

  stabilizedThis.sort((a, b) => {
    const order = comparator(a[0], b[0]);
    if (order !== 0) return order;
    return a[1] - b[1];
  });

  let data = stabilizedThis.map((el) => el[0]);

  if (name) {
    const query = name.toLowerCase();
    data = data.filter((course) => course.name.toLowerCase().includes(query));
  }

  if (status !== 'all') {
    data = data.filter((course) => (status === 'active' ? course.isActive : !course.isActive));
  }

  if (type !== 'all') {
    data = data.filter((course) => (type === 'level' ? course.isLevel : !course.isLevel));
  }

  return data;
}

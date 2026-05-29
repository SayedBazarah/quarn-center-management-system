import type { TableHeadCellProps } from 'src/components/table';
import type { IStudentItem, IStudentTableFilters } from 'src/types/student';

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
import { useGetAllEnrollments } from 'src/actions/enrollment';
import { deleteStudent, reviewStudent, useGetStudents } from 'src/actions/student';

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

import { StudentTableRow } from '../student-table-row';
import { StudentFormDialog } from '../student-form-dialog';
import { getStatusColor, useStudentStatus } from '../utils';
import { StudentTableToolbar } from '../student-table-toolbar';

// ----------------------------------------------------------------------

export function StudentsListView() {
  const { t } = useTranslate(['students', 'common']);
  const { options: statusOptions } = useStudentStatus();

  const STATUS_OPTIONS = [{ value: 'all', label: t('common:tabs.all') }, ...statusOptions];

  const TABLE_HEAD: TableHeadCellProps[] = [
    { id: 'name', label: t('list.columns.student') },
    { id: 'branch', label: t('list.columns.branch'), width: 160 },
    { id: 'shift', label: t('list.columns.shift'), width: 140 },
    { id: 'status', label: t('list.columns.status'), width: 110 },
    { id: '', width: 100 },
  ];

  const table = useTable();

  const confirmDialog = useBoolean();
  const createDialog = useBoolean();

  const { students, loading, error, refetch } = useGetStudents();
  // Admin & teacher live on enrollments, not the student — load them to power
  // those two filters (and to derive their dropdown options).
  const { enrollments } = useGetAllEnrollments();

  const [tableData, setTableData] = useState<IStudentItem[]>([]);

  useEffect(() => {
    setTableData(students);
  }, [students]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const statusTab = useUrlTab('all');
  const filters = useSetState<IStudentTableFilters>({
    name: '',
    status: 'all',
    branch: 'all',
    shift: 'all',
    admin: 'all',
    teacher: 'all',
  });
  // URL is the source of truth for the status tab so a refresh keeps the
  // user on the same Pending/Active/etc. view — filters.state.status is unused.
  const currentFilters: IStudentTableFilters = {
    ...filters.state,
    status: statusTab.value,
  };

  // Branch + shift options derived from the loaded students (no extra request).
  // Shift is matched by name (the same shift name repeats across branches).
  const branchOptions = useMemo(() => {
    const map = new Map<string, string>();
    students.forEach((s) => {
      if (s.branchId?._id) map.set(s.branchId._id, s.branchId.name);
    });
    return [...map.entries()].map(([value, label]) => ({ value, label }));
  }, [students]);

  const shiftOptions = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.shiftId?.name) set.add(s.shiftId.name);
    });
    return [...set].map((name) => ({ value: name, label: name }));
  }, [students]);

  // Admin/teacher options + per-student lookup maps, built from enrollments.
  const { adminOptions, teacherOptions, studentAdmins, studentTeachers } = useMemo(() => {
    const aOpts = new Map<string, string>();
    const tOpts = new Map<string, string>();
    const sAdmins = new Map<string, Set<string>>();
    const sTeachers = new Map<string, Set<string>>();

    enrollments.forEach((e) => {
      const sid = typeof e.studentId === 'string' ? e.studentId : e.studentId?._id;
      if (!sid) return;
      if (e.adminId?._id) {
        aOpts.set(e.adminId._id, e.adminId.name);
        if (!sAdmins.has(sid)) sAdmins.set(sid, new Set());
        sAdmins.get(sid)!.add(e.adminId._id);
      }
      if (e.teacherId?._id) {
        tOpts.set(e.teacherId._id, e.teacherId.name);
        if (!sTeachers.has(sid)) sTeachers.set(sid, new Set());
        sTeachers.get(sid)!.add(e.teacherId._id);
      }
    });

    return {
      adminOptions: [...aOpts].map(([value, label]) => ({ value, label })),
      teacherOptions: [...tOpts].map(([value, label]) => ({ value, label })),
      studentAdmins: sAdmins,
      studentTeachers: sTeachers,
    };
  }, [enrollments]);

  const dataFiltered = applyFilter({
    inputData: tableData,
    comparator: getComparator(table.order, table.orderBy),
    filters: currentFilters,
    studentAdmins,
    studentTeachers,
  });

  const dataInPage = rowInPage(dataFiltered, table.page, table.rowsPerPage);

  const notFound = !dataFiltered.length && !loading;

  const handleDeleteRow = useCallback(
    async (id: string) => {
      try {
        await deleteStudent(id);
        setTableData((prev) => prev.filter((row) => row.id !== id));
        table.onUpdatePageDeleteRow(dataInPage.length);
        toast.success(t('common:delete.success'));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('common:delete.failed'));
      }
    },
    [dataInPage.length, table, t]
  );

  const handleReviewRow = useCallback(
    async (id: string) => {
      try {
        await reviewStudent(id);
        refetch();
        toast.success('Sent back for re-review');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Re-review failed');
      }
    },
    [refetch]
  );

  const handleDeleteRows = useCallback(async () => {
    try {
      await Promise.all(table.selected.map((id) => deleteStudent(id)));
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
          i18nKey="delete.confirmBulkStudents"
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
            {STATUS_OPTIONS.map((tab) => (
              <Tab
                key={tab.value}
                iconPosition="end"
                value={tab.value}
                label={tab.label}
                icon={
                  <Label
                    variant={(tab.value === currentFilters.status && 'filled') || 'soft'}
                    color={tab.value === 'all' ? 'default' : getStatusColor(tab.value as any)}
                  >
                    {tab.value === 'all'
                      ? students.length
                      : students.filter((s) => s.status === tab.value).length}
                  </Label>
                }
              />
            ))}
          </Tabs>

          <StudentTableToolbar
            filters={filters}
            onResetPage={table.onResetPage}
            options={{
              branches: branchOptions,
              shifts: shiftOptions,
              admins: adminOptions,
              teachers: teacherOptions,
            }}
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
                        <StudentTableRow
                          key={row.id}
                          row={row}
                          selected={table.selected.includes(row.id)}
                          onSelectRow={() => table.onSelectRow(row.id)}
                          onDeleteRow={() => handleDeleteRow(row.id)}
                          onReviewRow={() => handleReviewRow(row.id)}
                          detailsHref={paths.dashboard.student.details(row.id)}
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

      <StudentFormDialog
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
  inputData: IStudentItem[];
  filters: IStudentTableFilters;
  comparator: (a: any, b: any) => number;
  studentAdmins: Map<string, Set<string>>;
  studentTeachers: Map<string, Set<string>>;
};

function applyFilter({
  inputData,
  comparator,
  filters,
  studentAdmins,
  studentTeachers,
}: ApplyFilterProps) {
  const { name, status, branch, shift, admin, teacher } = filters;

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
      (student) =>
        student.name.toLowerCase().includes(query) || student.phone.toLowerCase().includes(query)
    );
  }

  if (status !== 'all') {
    data = data.filter((student) => student.status === status);
  }

  if (branch !== 'all') {
    data = data.filter((student) => student.branchId?._id === branch);
  }

  if (shift !== 'all') {
    data = data.filter((student) => student.shiftId?.name === shift);
  }

  // Admin/teacher come from the student's enrollments (one student → many).
  if (admin !== 'all') {
    data = data.filter((student) => studentAdmins.get(student.id)?.has(admin));
  }

  if (teacher !== 'all') {
    data = data.filter((student) => studentTeachers.get(student.id)?.has(teacher));
  }

  return data;
}

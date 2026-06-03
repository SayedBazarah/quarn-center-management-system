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

import { today } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';
import { markAbsent, useGetAbsentToday } from 'src/actions/attendance';
import { updateEnrollment, useGetAllEnrollments } from 'src/actions/enrollment';
import {
  deleteStudent,
  reviewStudent,
  useGetStudents,
  useStudentFormOptions,
} from 'src/actions/student';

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

import { usePermissions } from 'src/auth/hooks';

import { getLateBadge } from '../enrollment-utils';
import { StudentTableRow } from '../student-table-row';
import { StudentMoveDialog } from '../student-move-dialog';
import { StudentFormDialog } from '../student-form-dialog';
import { StudentTableToolbar } from '../student-table-toolbar';

// ----------------------------------------------------------------------

export function StudentsListView() {
  const { t } = useTranslate(['students', 'common']);
  const { has } = usePermissions();
  const canMarkAbsent = has('MARK.ATTENDANCE');
  // Reassigning the level's teacher/admin is an enrollment update.
  const canMove = has('UPDATE.ENROLLMENT');

  const TABLE_HEAD: TableHeadCellProps[] = [
    { id: 'name', label: t('list.columns.student') },
    { id: 'branch', label: t('list.columns.branch'), width: 160 },
    { id: 'shift', label: t('list.columns.shift'), width: 140 },
    { id: 'levelName', label: t('list.columns.level'), width: 160 },
    { id: 'levelTeacher', label: t('list.columns.teacher'), width: 160 },
    { id: 'levelAdmin', label: t('list.columns.admin'), width: 160 },
    { id: '', width: 100 },
  ];

  const table = useTable();

  const confirmDialog = useBoolean();
  const absentConfirm = useBoolean();
  const createDialog = useBoolean();
  const moveDialog = useBoolean();

  const { students, loading, error, refetch } = useGetStudents();
  // Admin & teacher live on enrollments, not the student — load them to power
  // those two filters (and to derive their dropdown options).
  const { enrollments, refetch: refetchEnrollments } = useGetAllEnrollments();
  // Full active staff lists for the bulk "Move" dialog (all branches — selected
  // students may span several). Only fetched for users who can reassign.
  const { admins: moveAdmins, teachers: moveTeachers } = useStudentFormOptions(canMove);
  // Student ids absent today (visibility-scoped by the API) — drives the
  // "Absent today" view tab.
  const { absentIds, refetch: refetchAbsent } = useGetAbsentToday();

  const [tableData, setTableData] = useState<IStudentItem[]>([]);

  useEffect(() => {
    setTableData(students);
  }, [students]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  // The top tab is now a "view" (all / fired / absent today / late) rather than
  // a plain status. URL-backed so a refresh keeps the user on the same view.
  const viewTab = useUrlTab('all');
  const filters = useSetState<IStudentTableFilters>({
    name: '',
    status: 'all',
    branch: [],
    shift: [],
    admin: [],
    teacher: [],
    level: 'all',
  });
  const currentFilters: IStudentTableFilters = filters.state;

  // Branch + shift options derived from the loaded students (no extra request).
  const branchOptions = useMemo(() => {
    const map = new Map<string, string>();
    students.forEach((s) => {
      if (s.branchId?._id) map.set(s.branchId._id, s.branchId.name);
    });
    return [...map.entries()].map(([value, label]) => ({ value, label }));
  }, [students]);

  // Key by shift _id (not name) so a renamed shift shows once with its current
  // name. Matching by name would list both old and new after a rename, because
  // shifts are per-branch documents and the same name can diverge across them.
  // Scoped to the selected branch(es): a shift only appears when its branch is in
  // the Branch filter (or no branch is selected), so other branches' shifts
  // (e.g. same concept, different name) don't clutter the list.
  const shiftOptions = useMemo(() => {
    const map = new Map<string, { name: string; branchId: string; branchName: string }>();
    students.forEach((s) => {
      if (s.shiftId?._id) {
        map.set(s.shiftId._id, {
          name: s.shiftId.name,
          branchId: s.branchId?._id ?? '',
          branchName: s.branchId?.name ?? '',
        });
      }
    });
    const branchSel = currentFilters.branch;
    return [...map.entries()]
      .filter(([, info]) => branchSel.length === 0 || branchSel.includes(info.branchId))
      // Label includes the branch so same-named shifts across branches are clear,
      // e.g. "فترة صباحية (فرع رئيسي)".
      .map(([value, info]) => ({
        value,
        label: info.branchName ? `${info.name} (${info.branchName})` : info.name,
      }));
  }, [students, currentFilters.branch]);

  // When the branch selection narrows the available shifts, drop any selected
  // shift that's no longer in scope (otherwise it would filter invisibly).
  useEffect(() => {
    const valid = new Set(shiftOptions.map((o) => o.value));
    const pruned = currentFilters.shift.filter((id) => valid.has(id));
    if (pruned.length !== currentFilters.shift.length) {
      filters.setState({ shift: pruned });
    }
  }, [shiftOptions, currentFilters.shift, filters]);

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

  // A student's "level" is the level-course (course.isLevel) they're enrolled in.
  // Build studentId → { id, name } (prefer the ACTIVE one, else the most recent),
  // plus the level dropdown options — all from enrollments (no extra request).
  const { levelByStudent, levelOptions, levelEnrollmentByStudent, levelStaffByStudent } =
    useMemo(() => {
      const map = new Map<string, { id: string; name: string }>();
      const seenActive = new Set<string>();
      const opts = new Map<string, string>();
      // studentId → id of their OPEN (active/pending) level enrollment — the one a
      // bulk "Move" reassigns. At most one per student (one open enrollment/type).
      const openLevelEnrollment = new Map<string, string>();
      // studentId → teacher/admin names of their ACTIVE level enrollment (shown
      // in the list columns; only populated when there's an active level).
      const staff = new Map<string, { teacher: string; admin: string }>();

      enrollments.forEach((e) => {
        const course = e.courseId;
        if (!course?.isLevel || !course._id) return;
        opts.set(course._id, course.name);

        const sid = typeof e.studentId === 'string' ? e.studentId : e.studentId?._id;
        if (!sid) return;

        if (e.status === 'ACTIVE' || e.status === 'PENDING') {
          openLevelEnrollment.set(sid, e._id);
        }

        // First ACTIVE wins; otherwise keep the first seen (enrollments come sorted
        // newest-first from the API) until an ACTIVE one shows up.
        const isActive = e.status === 'ACTIVE';
        if (isActive && !seenActive.has(sid)) {
          map.set(sid, { id: course._id, name: course.name });
          staff.set(sid, { teacher: e.teacherId?.name ?? '', admin: e.adminId?.name ?? '' });
          seenActive.add(sid);
        } else if (!map.has(sid)) {
          map.set(sid, { id: course._id, name: course.name });
        }
      });

      return {
        levelByStudent: map,
        levelOptions: [...opts].map(([value, label]) => ({ value, label })),
        levelEnrollmentByStudent: openLevelEnrollment,
        levelStaffByStudent: staff,
      };
    }, [enrollments]);

  // "Late" = student has an ACTIVE enrollment whose (startDate + course
  // duration) is already in the past (same rule as the enrollment late badge).
  const lateStudentIds = useMemo(() => {
    const set = new Set<string>();
    enrollments.forEach((e) => {
      if (e.status !== 'ACTIVE') return;
      const sid = typeof e.studentId === 'string' ? e.studentId : e.studentId?._id;
      if (sid && getLateBadge(e.startDate, e.courseId)) set.add(sid);
    });
    return set;
  }, [enrollments]);

  // Counts shown next to each view tab.
  const viewCounts = useMemo(
    () => ({
      all: students.length,
      fired: students.filter((s) => s.fired).length,
      absent: students.filter((s) => absentIds.has(s.id)).length,
      late: students.filter((s) => lateStudentIds.has(s.id)).length,
    }),
    [students, absentIds, lateStudentIds]
  );

  const VIEW_OPTIONS = [
    { value: 'all', label: t('list.views.all'), color: 'default' as const },
    { value: 'fired', label: t('list.views.fired'), color: 'error' as const },
    { value: 'absent', label: t('list.views.absent'), color: 'warning' as const },
    { value: 'late', label: t('list.views.late'), color: 'error' as const },
  ];

  // Merge each student's level onto the row so the Level column + filter + sort
  // can use it (levelName/levelId are UI-only fields, see IStudentItem).
  const rows = useMemo(
    () =>
      tableData.map((s) => ({
        ...s,
        levelId: levelByStudent.get(s.id)?.id ?? '',
        levelName: levelByStudent.get(s.id)?.name ?? '',
        levelTeacher: levelStaffByStudent.get(s.id)?.teacher ?? '',
        levelAdmin: levelStaffByStudent.get(s.id)?.admin ?? '',
        isLate: lateStudentIds.has(s.id),
      })),
    [tableData, levelByStudent, levelStaffByStudent, lateStudentIds]
  );

  const dataFiltered = applyFilter({
    inputData: rows,
    comparator: getComparator(table.order, table.orderBy),
    filters: currentFilters,
    studentAdmins,
    studentTeachers,
    view: viewTab.value,
    absentIds,
    lateStudentIds,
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

  // Mark every selected student absent for TODAY (Egypt time). Idempotent on the
  // API, so re-marking an already-absent student is a no-op.
  const handleMarkAbsentRows = useCallback(async () => {
    const date = today('YYYY-MM-DD');
    try {
      await Promise.all(table.selected.map((id) => markAbsent(id, date)));
      toast.success(t('list.bulk.absentSuccess', { count: table.selected.length }));
      table.onSelectAllRows(false, []);
      refetchAbsent();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('list.bulk.absentFailed'));
    }
  }, [table, t, refetchAbsent]);

  // Bulk-reassign the level teacher and/or admin for the selected students.
  // Targets each student's OPEN level enrollment; students without one are
  // skipped (and reported). For non-approvers the change is queued for approval.
  const handleMoveRows = useCallback(
    async (values: { teacherId?: string; adminId?: string }) => {
      const targetIds = table.selected
        .map((sid) => levelEnrollmentByStudent.get(sid))
        .filter((id): id is string => !!id);
      const skipped = table.selected.length - targetIds.length;

      if (targetIds.length === 0) {
        toast.error(t('list.bulk.moveNoLevel'));
        return;
      }

      try {
        await Promise.all(targetIds.map((id) => updateEnrollment(id, values)));
        toast.success(t('list.bulk.moveSuccess', { count: targetIds.length }));
        if (skipped > 0) toast.warning(t('list.bulk.moveSkipped', { count: skipped }));
        moveDialog.onFalse();
        table.onSelectAllRows(false, []);
        refetchEnrollments();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('list.bulk.moveFailed'));
      }
    },
    [table, levelEnrollmentByStudent, moveDialog, refetchEnrollments, t]
  );

  const handleFilterView = useCallback(
    (_event: React.SyntheticEvent, newValue: string) => {
      table.onResetPage();
      viewTab.setValue(newValue);
    },
    [viewTab, table]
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

  const renderAbsentConfirmDialog = () => (
    <ConfirmDialog
      open={absentConfirm.value}
      onClose={absentConfirm.onFalse}
      title={t('list.bulk.absentConfirmTitle')}
      content={
        <Trans
          i18nKey="list.bulk.absentConfirmContent"
          ns="students"
          values={{ count: table.selected.length }}
          components={{ strong: <strong /> }}
        />
      }
      action={
        <Button
          variant="contained"
          color="warning"
          onClick={() => {
            handleMarkAbsentRows();
            absentConfirm.onFalse();
          }}
        >
          {t('list.bulk.absentAction')}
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
            value={viewTab.value}
            onChange={handleFilterView}
            sx={[
              (theme) => ({
                px: { md: 2.5 },
                boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
              }),
            ]}
          >
            {VIEW_OPTIONS.map((tab) => (
              <Tab
                key={tab.value}
                iconPosition="end"
                value={tab.value}
                label={tab.label}
                icon={
                  <Label
                    variant={(tab.value === viewTab.value && 'filled') || 'soft'}
                    color={tab.color}
                  >
                    {viewCounts[tab.value as keyof typeof viewCounts]}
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
              levels: levelOptions,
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
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {canMarkAbsent && (
                    <Tooltip title={t('list.bulk.absentTooltip')}>
                      <IconButton color="warning" onClick={absentConfirm.onTrue}>
                        <Iconify icon="solar:calendar-date-bold" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {canMove && (
                    <Tooltip title={t('list.bulk.moveTooltip')}>
                      <IconButton color="info" onClick={moveDialog.onTrue}>
                        <Iconify icon="solar:transfer-horizontal-bold-duotone" />
                      </IconButton>
                    </Tooltip>
                  )}
                  <Tooltip title={t('common:actions.delete')}>
                    <IconButton color="primary" onClick={confirmDialog.onTrue}>
                      <Iconify icon="solar:trash-bin-trash-bold" />
                    </IconButton>
                  </Tooltip>
                </Box>
              }
            />

            <Scrollbar>
              <Table size={table.dense ? 'small' : 'medium'} sx={{ minWidth: 1280 }}>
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

      <StudentMoveDialog
        open={moveDialog.value}
        onClose={moveDialog.onFalse}
        count={table.selected.length}
        admins={moveAdmins}
        teachers={moveTeachers}
        onSubmit={handleMoveRows}
      />

      {renderConfirmDialog()}
      {renderAbsentConfirmDialog()}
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
  view: string;
  absentIds: Set<string>;
  lateStudentIds: Set<string>;
};

function applyFilter({
  inputData,
  comparator,
  filters,
  studentAdmins,
  studentTeachers,
  view,
  absentIds,
  lateStudentIds,
}: ApplyFilterProps) {
  const { name, branch, shift, admin, teacher, level } = filters;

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

  // Top view tab: all / fired / absent-today / late.
  if (view === 'fired') {
    data = data.filter((student) => student.fired);
  } else if (view === 'absent') {
    data = data.filter((student) => absentIds.has(student.id));
  } else if (view === 'late') {
    data = data.filter((student) => lateStudentIds.has(student.id));
  }

  // Multi-select filters: an empty array means "no filter". A student matches if
  // its value is among the selected ones (OR within a filter).
  if (branch.length) {
    data = data.filter((student) => !!student.branchId && branch.includes(student.branchId._id));
  }

  if (shift.length) {
    data = data.filter((student) => !!student.shiftId && shift.includes(student.shiftId._id));
  }

  // Admin/teacher come from the student's enrollments (one student → many).
  if (admin.length) {
    data = data.filter((student) => {
      const ids = studentAdmins.get(student.id);
      return !!ids && admin.some((a) => ids.has(a));
    });
  }

  if (teacher.length) {
    data = data.filter((student) => {
      const ids = studentTeachers.get(student.id);
      return !!ids && teacher.some((tch) => ids.has(tch));
    });
  }

  // Level lives on the membership, merged onto the row as `levelId`.
  if (level !== 'all') {
    data = data.filter((student) => student.levelId === level);
  }

  return data;
}

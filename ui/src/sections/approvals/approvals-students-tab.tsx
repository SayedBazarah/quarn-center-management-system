import type { IStudentItem } from 'src/types/student';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';

import { fDate, fDateTime } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { acceptStudent, rejectStudent } from 'src/actions/student';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

import { RejectReasonDialog } from './reject-reason-dialog';

// ----------------------------------------------------------------------

type Props = {
  students: IStudentItem[];
  loading: boolean;
  error: string | null;
  onChanged: () => void;
};

type RejectKind = { student: IStudentItem; kind: 'new' | 'edit' } | null;

/** Scalar fields where showing a from→to diff makes sense in the approval card. */
const DIFF_FIELDS: Array<{ key: string; commonLabelKey: string }> = [
  { key: 'name', commonLabelKey: 'common:fields.fullName' },
  { key: 'phone', commonLabelKey: 'common:fields.phoneNumber' },
  { key: 'email', commonLabelKey: 'common:fields.email' },
  { key: 'nationalId', commonLabelKey: 'common:fields.nationalId' },
  { key: 'gender', commonLabelKey: 'common:fields.gender' },
  { key: 'birthDate', commonLabelKey: 'common:fields.birthDate' },
  { key: 'address', commonLabelKey: 'common:fields.address' },
  { key: 'parentName', commonLabelKey: 'students:dialog.fields.parentName' },
  { key: 'parentPhone', commonLabelKey: 'students:dialog.fields.parentPhone' },
];

export function ApprovalsStudentsTab({ students, loading, error, onChanged }: Props) {
  const { t } = useTranslate(['approvals', 'common', 'students']);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<RejectKind>(null);

  // Split: students still in the PENDING create queue (no staged edit) vs.
  // live students with a pendingChange (a non-approver's edit).
  const pendingNew = students.filter((s) => s.status === 'PENDING' && !s.pendingChange);
  const pendingEdits = students.filter((s) => !!s.pendingChange);

  const handleAccept = async (student: IStudentItem, kind: 'new' | 'edit') => {
    setBusyId(student.id);
    try {
      await acceptStudent(student.id);
      toast.success(
        kind === 'edit'
          ? t('students.edit.toastApproved')
          : t('students.toast.accepted', { name: student.name })
      );
      onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : kind === 'edit'
            ? t('students.edit.toastApproveFailed')
            : t('students.toast.acceptFailed')
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (reason: string) => {
    if (!rejectTarget) return;
    try {
      await rejectStudent(rejectTarget.student.id, reason);
      toast.success(
        rejectTarget.kind === 'edit'
          ? t('students.edit.toastRejected')
          : t('students.toast.rejected', { name: rejectTarget.student.name })
      );
      setRejectTarget(null);
      onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : rejectTarget.kind === 'edit'
            ? t('students.edit.toastRejectFailed')
            : t('students.toast.rejectFailed')
      );
    }
  };

  const renderEditCard = (student: IStudentItem) => {
    const change = student.pendingChange!;
    const requester =
      typeof change.requestedBy === 'object' && change.requestedBy
        ? change.requestedBy.name
        : null;
    const changes = (change.changes ?? {}) as Record<string, unknown>;

    const scalarRows = DIFF_FIELDS.flatMap(({ key, commonLabelKey }) => {
      const proposed = changes[key];
      if (proposed === undefined) return [];
      const current = (student as unknown as Record<string, unknown>)[key];
      if (proposed === current || (proposed === '' && !current)) return [];
      const display = (v: unknown): string => {
        if (v === null || v === undefined || v === '') return '—';
        if (key === 'birthDate' && typeof v === 'string') return fDate(v);
        return String(v);
      };
      return [{ label: t(commonLabelKey as never), from: display(current), to: display(proposed) }];
    });

    const refRows: string[] = [];
    if (changes.branchId && String(changes.branchId) !== String(student.branchId?._id ?? ''))
      refRows.push(t('students.edit.branchChanged'));
    if (changes.shiftId && String(changes.shiftId) !== String(student.shiftId?._id ?? ''))
      refRows.push(t('students.edit.shiftChanged'));
    if (changes.courseId !== undefined && String(changes.courseId ?? '') !== '')
      refRows.push(t('students.edit.courseChanged'));

    const hasAnyDiff = scalarRows.length > 0 || refRows.length > 0;

    return (
      <Card key={student.id} sx={{ p: 3 }}>
        <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
          <Avatar alt={student.name} src={student.avatar}>
            {student.name.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flex: '1 1 auto' }}>
            <Typography variant="subtitle1">{student.name}</Typography>
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              {student.branchId?.name ?? '—'}
              {student.shiftId?.name ? ` · ${student.shiftId.name}` : ''}
            </Typography>
          </Box>
          <Label variant="soft" color="info">
            {t('students.edit.badge')}
          </Label>
        </Box>

        <Divider sx={{ my: 2.5, borderStyle: 'dashed' }} />

        {hasAnyDiff ? (
          <Stack spacing={1}>
            {scalarRows.map((row) => (
              <Box
                key={row.label}
                sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}
              >
                <Typography variant="body2" sx={{ width: 110, color: 'text.secondary' }}>
                  {row.label}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ color: 'text.disabled', textDecoration: 'line-through' }}
                >
                  {row.from}
                </Typography>
                <Iconify icon="eva:arrow-forward-fill" width={16} sx={{ color: 'text.disabled' }} />
                <Typography variant="subtitle2">{row.to}</Typography>
              </Box>
            ))}
            {refRows.map((row) => (
              <Box key={row} sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
                <Iconify icon="solar:info-circle-bold" width={16} sx={{ color: 'info.main' }} />
                <Typography variant="body2">{row}</Typography>
              </Box>
            ))}
          </Stack>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.disabled' }}>
            {t('students.edit.diffEmpty')}
          </Typography>
        )}

        <Typography variant="caption" sx={{ mt: 2, display: 'block', color: 'text.disabled' }}>
          {requester
            ? t('students.edit.requestedBy', { name: requester })
            : t('students.edit.requested')}
          {change.requestedAt ? ` · ${fDateTime(change.requestedAt)}` : ''}
        </Typography>

        <Box sx={{ mt: 2.5, gap: 1, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            color="success"
            startIcon={<Iconify icon="solar:check-circle-bold" />}
            loading={busyId === student.id}
            onClick={() => handleAccept(student, 'edit')}
          >
            {t('common:actions.approve')}
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<Iconify icon="solar:close-circle-bold" />}
            disabled={busyId === student.id}
            onClick={() => setRejectTarget({ student, kind: 'edit' })}
          >
            {t('common:actions.reject')}
          </Button>
        </Box>
      </Card>
    );
  };

  if (loading) return <LoadingScreen />;

  if (error || (pendingNew.length === 0 && pendingEdits.length === 0)) {
    return (
      <Card>
        <EmptyContent
          title={error ?? t('students.emptyTitle')}
          description={error ? undefined : t('students.emptySubtitle')}
          sx={{ py: 8 }}
        />
      </Card>
    );
  }

  return (
    <>
      {pendingEdits.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {t('students.editsSectionTitle')}
          </Typography>
          <Box
            sx={{
              gap: 3,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
            }}
          >
            {pendingEdits.map(renderEditCard)}
          </Box>
        </Box>
      )}

      {pendingNew.length > 0 && (
        <Box>
          {pendingEdits.length > 0 && (
            <Typography variant="h6" sx={{ mb: 2 }}>
              {t('students.newSectionTitle')}
            </Typography>
          )}
          <Card>
            <TableContainer sx={{ overflow: 'unset' }}>
              <Scrollbar>
                <Table sx={{ minWidth: 720 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('students.columns.student')}</TableCell>
                      <TableCell>{t('students.columns.branch')}</TableCell>
                      <TableCell>{t('students.columns.shift')}</TableCell>
                      <TableCell>{t('students.columns.registered')}</TableCell>
                      <TableCell align="right">{t('students.columns.actions')}</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {pendingNew.map((student) => (
                      <TableRow key={student.id} hover>
                        <TableCell>
                          <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                            <Avatar alt={student.name} src={student.avatar}>
                              {student.name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                              <Typography variant="subtitle2">{student.name}</Typography>
                              <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                                {student.phone}
                              </Typography>
                            </Box>
                          </Box>
                        </TableCell>

                        <TableCell>{student.branchId?.name ?? '—'}</TableCell>
                        <TableCell>{student.shiftId?.name ?? '—'}</TableCell>
                        <TableCell>
                          <Label variant="soft" color="warning">
                            {fDate(student.createdAt)}
                          </Label>
                        </TableCell>

                        <TableCell align="right">
                          <Box sx={{ gap: 1, display: 'flex', justifyContent: 'flex-end' }}>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<Iconify icon="solar:check-circle-bold" />}
                              loading={busyId === student.id}
                              onClick={() => handleAccept(student, 'new')}
                            >
                              {t('common:actions.accept')}
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<Iconify icon="solar:close-circle-bold" />}
                              disabled={busyId === student.id}
                              onClick={() => setRejectTarget({ student, kind: 'new' })}
                            >
                              {t('common:actions.reject')}
                            </Button>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Scrollbar>
            </TableContainer>
          </Card>
        </Box>
      )}

      <RejectReasonDialog
        open={!!rejectTarget}
        title={
          rejectTarget
            ? t('rejectDialog.rejectStudent', { name: rejectTarget.student.name })
            : t('rejectDialog.rejectStudentFallback')
        }
        onClose={() => setRejectTarget(null)}
        onConfirm={handleReject}
      />
    </>
  );
}

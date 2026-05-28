import type { IStudentItem } from 'src/types/student';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import TableRow from '@mui/material/TableRow';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';

import { fDate } from 'src/utils/format-time';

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

export function ApprovalsStudentsTab({ students, loading, error, onChanged }: Props) {
  const { t } = useTranslate(['approvals', 'common']);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<IStudentItem | null>(null);

  const handleAccept = async (student: IStudentItem) => {
    setBusyId(student.id);
    try {
      await acceptStudent(student.id);
      toast.success(t('students.toast.accepted', { name: student.name }));
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('students.toast.acceptFailed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (reason: string) => {
    if (!rejectTarget) return;
    try {
      await rejectStudent(rejectTarget.id, reason);
      toast.success(t('students.toast.rejected', { name: rejectTarget.name }));
      setRejectTarget(null);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('students.toast.rejectFailed'));
    }
  };

  if (loading) return <LoadingScreen />;

  if (error || students.length === 0) {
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
                {students.map((student) => (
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
                          onClick={() => handleAccept(student)}
                        >
                          {t('common:actions.accept')}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<Iconify icon="solar:close-circle-bold" />}
                          disabled={busyId === student.id}
                          onClick={() => setRejectTarget(student)}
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

      <RejectReasonDialog
        open={!!rejectTarget}
        title={
          rejectTarget
            ? t('rejectDialog.rejectStudent', { name: rejectTarget.name })
            : t('rejectDialog.rejectStudentFallback')
        }
        onClose={() => setRejectTarget(null)}
        onConfirm={handleReject}
      />
    </>
  );
}

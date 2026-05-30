import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useTranslate } from 'src/locales';
import { useGetUsers } from 'src/actions/user';
import axios, { endpoints } from 'src/lib/axios';
import { registerMember } from 'src/actions/level';
import { useGetStudents } from 'src/actions/student';

import { toast } from 'src/components/snackbar';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  levelId: string;
  onClose: () => void;
  onSuccess: () => void;
};

export function LevelRegisterDialog({ open, levelId, onClose, onSuccess }: Props) {
  const { t } = useTranslate(['levels', 'common']);

  const { students } = useGetStudents();
  const { users } = useGetUsers();

  const [studentId, setStudentId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [takenIds, setTakenIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Students already registered in any level (one level at a time).
  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setStudentId('');
    setTeacherId('');
    (async () => {
      try {
        const res = await axios.get<any[]>(`${endpoints.levels}/memberships`);
        if (active) {
          setTakenIds((res.data ?? []).map((m) => String(m.studentId?._id ?? m.studentId)));
        }
      } catch {
        if (active) setTakenIds([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [open]);

  const studentOptions = useMemo(
    () =>
      students.filter((s) => s.status === 'ACTIVE' && !takenIds.includes(String(s._id ?? s.id))),
    [students, takenIds]
  );

  const teacherOptions = useMemo(
    () => users.filter((u: any) => u.roleId?.name === 'Teacher'),
    [users]
  );

  const handleSubmit = async () => {
    if (!studentId || !teacherId) return;
    setSubmitting(true);
    try {
      await registerMember(levelId, { studentId, teacherId });
      toast.success(t('members.toast.registered'));
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('members.toast.failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog fullWidth maxWidth="sm" open={open} onClose={onClose}>
      <DialogTitle sx={{ pb: 2 }}>{t('register.title')}</DialogTitle>

      <DialogContent sx={{ typography: 'body2' }}>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <TextField
            select
            fullWidth
            label={t('register.student')}
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            helperText={studentOptions.length === 0 ? t('register.noStudents') : undefined}
          >
            {studentOptions.map((s) => (
              <MenuItem key={s.id} value={s._id ?? s.id}>
                {s.name}
                {s.phone ? ` — ${s.phone}` : ''}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            label={t('register.teacher')}
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
          >
            {teacherOptions.map((u: any) => (
              <MenuItem key={u._id ?? u.id} value={u._id ?? u.id}>
                {u.name}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common:actions.cancel')}
        </Button>
        <Button
          variant="contained"
          loading={submitting}
          disabled={!studentId || !teacherId}
          onClick={handleSubmit}
        >
          {t('register.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

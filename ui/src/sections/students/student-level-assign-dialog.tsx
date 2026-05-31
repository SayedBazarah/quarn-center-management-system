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
import { registerMember, useGetLevels } from 'src/actions/level';

import { toast } from 'src/components/snackbar';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  studentId: string;
  onClose: () => void;
  onSuccess: () => void;
};

export function StudentLevelAssignDialog({ open, studentId, onClose, onSuccess }: Props) {
  const { t } = useTranslate(['levels', 'common']);

  const { levels } = useGetLevels();
  const { users } = useGetUsers();

  const [levelId, setLevelId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setLevelId('');
      setTeacherId('');
    }
  }, [open]);

  const levelOptions = useMemo(() => levels.filter((l) => l.isActive), [levels]);

  const teacherOptions = useMemo(
    () => users.filter((u: any) => u.roleId?.name === 'Teacher'),
    [users]
  );

  const handleSubmit = async () => {
    if (!levelId || !teacherId) return;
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
      <DialogTitle sx={{ pb: 2 }}>{t('register.assignTitle')}</DialogTitle>

      <DialogContent sx={{ typography: 'body2' }}>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <TextField
            select
            fullWidth
            label={t('register.level')}
            value={levelId}
            onChange={(e) => setLevelId(e.target.value)}
            helperText={levelOptions.length === 0 ? t('register.noLevels') : undefined}
          >
            {levelOptions.map((l) => (
              <MenuItem key={l.id} value={l._id ?? l.id}>
                {l.name}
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
          disabled={!levelId || !teacherId}
          onClick={handleSubmit}
        >
          {t('register.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

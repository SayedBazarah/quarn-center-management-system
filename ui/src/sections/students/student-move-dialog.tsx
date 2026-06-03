// Bulk-reassign the level admin/teacher for several selected students at once.
import type { IStudentOption } from 'src/types/student';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useTranslate } from 'src/locales';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  /** Number of selected students. */
  count: number;
  admins: IStudentOption[];
  teachers: IStudentOption[];
  /** Applies the chosen teacher/admin to the selected students' level enrollments. */
  onSubmit: (values: { teacherId?: string; adminId?: string }) => Promise<void>;
};

export function StudentMoveDialog({ open, onClose, count, admins, teachers, onSubmit }: Props) {
  const { t } = useTranslate(['students', 'common']);

  const [teacherId, setTeacherId] = useState('');
  const [adminId, setAdminId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTeacherId('');
      setAdminId('');
    }
  }, [open]);

  const nothingChosen = !teacherId && !adminId;

  const handleSubmit = async () => {
    if (nothingChosen) return;
    setSubmitting(true);
    try {
      await onSubmit({
        teacherId: teacherId || undefined,
        adminId: adminId || undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog fullWidth maxWidth="xs" open={open} onClose={onClose}>
      <DialogTitle sx={{ pb: 2 }}>{t('moveDialog.title')}</DialogTitle>

      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('moveDialog.subtitle', { count })}
          </Typography>

          <FormControl fullWidth>
            <InputLabel id="move-teacher-label">{t('moveDialog.teacher')}</InputLabel>
            <Select
              labelId="move-teacher-label"
              label={t('moveDialog.teacher')}
              value={teacherId}
              onChange={(event) => setTeacherId(event.target.value)}
            >
              <MenuItem value="">
                <em>{t('moveDialog.noChange')}</em>
              </MenuItem>
              {teachers.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="move-admin-label">{t('moveDialog.admin')}</InputLabel>
            <Select
              labelId="move-admin-label"
              label={t('moveDialog.admin')}
              value={adminId}
              onChange={(event) => setAdminId(event.target.value)}
            >
              <MenuItem value="">
                <em>{t('moveDialog.noChange')}</em>
              </MenuItem>
              {admins.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common:actions.cancel')}
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          loading={submitting}
          disabled={nothingChosen}
        >
          {t('moveDialog.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

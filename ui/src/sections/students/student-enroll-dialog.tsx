// Enroll a student into a course (creates an enrollment with a start date + staff).
import type { IStudentOption } from 'src/types/student';

import dayjs from 'dayjs';
import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { useTranslate } from 'src/locales';
import { useGetCourses } from 'src/actions/course';
import { createEnrollment } from 'src/actions/enrollment';

import { toast } from 'src/components/snackbar';

import { usePermissions } from 'src/auth/hooks';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  studentId: string;
  /** Enroll into a level (course.isLevel) vs a regular course — filters + labels. */
  isLevel?: boolean;
  /** Courses the student is already actively enrolled in (excluded from the list). */
  excludeCourseIds: string[];
  admins: IStudentOption[];
  teachers: IStudentOption[];
};

export function StudentEnrollDialog({
  open,
  onClose,
  onSuccess,
  studentId,
  isLevel = false,
  excludeCourseIds,
  admins,
  teachers,
}: Props) {
  const { t } = useTranslate(['students', 'common']);
  const { courses, loading } = useGetCourses();
  const { has } = usePermissions();
  // A non-approver (Supervisor) creates a PENDING enrollment that awaits approval.
  const isApprover = has('ACCEPT.ENROLLMENT');

  const [courseId, setCourseId] = useState('');
  const [startDate, setStartDate] = useState<dayjs.Dayjs | null>(dayjs());
  const [adminId, setAdminId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setCourseId('');
      setStartDate(dayjs());
      setAdminId('');
      setTeacherId('');
    }
  }, [open]);

  const available = courses.filter(
    (course) =>
      course.isActive && !!course.isLevel === isLevel && !excludeCourseIds.includes(course._id)
  );

  const handleSubmit = async () => {
    if (!courseId) return;
    setSubmitting(true);
    try {
      await createEnrollment({
        studentId,
        courseId,
        startDate: startDate ? startDate.toISOString() : undefined,
        adminId: adminId || undefined,
        teacherId: teacherId || undefined,
      });
      toast.success(
        isApprover ? t('enrollDialog.toast.enrolled') : t('enrollDialog.toast.submitted')
      );
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('enrollDialog.toast.failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog fullWidth maxWidth="xs" open={open} onClose={onClose}>
      <DialogTitle sx={{ pb: 2 }}>
        {t(isLevel ? 'enrollDialog.titleLevel' : 'enrollDialog.title')}
      </DialogTitle>

      <DialogContent>
        {!loading && available.length === 0 ? (
          <Alert severity="info" sx={{ mt: 1 }}>
            {t(isLevel ? 'enrollDialog.noMoreLevels' : 'enrollDialog.noMoreCourses')}
          </Alert>
        ) : (
          <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
            <FormControl fullWidth>
              <InputLabel id="enroll-course-label">
                {t(isLevel ? 'enrollDialog.fields.level' : 'enrollDialog.fields.course')}
              </InputLabel>
              <Select
                labelId="enroll-course-label"
                label={t(isLevel ? 'enrollDialog.fields.level' : 'enrollDialog.fields.course')}
                value={courseId}
                onChange={(event) => setCourseId(event.target.value)}
                disabled={loading}
              >
                {available.map((course) => (
                  <MenuItem key={course._id} value={course._id}>
                    {course.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <DatePicker
              label={t('common:fields.startDate')}
              value={startDate}
              onChange={(value) => setStartDate(value)}
              slotProps={{
                textField: {
                  fullWidth: true,
                  helperText: t('enrollDialog.helper'),
                },
              }}
            />

            <FormControl fullWidth>
              <InputLabel id="enroll-admin-label">{t('enrollDialog.fields.admin')}</InputLabel>
              <Select
                labelId="enroll-admin-label"
                label={t('enrollDialog.fields.admin')}
                value={adminId}
                onChange={(event) => setAdminId(event.target.value)}
              >
                <MenuItem value="">
                  <em>{t('common:misc.none')}</em>
                </MenuItem>
                {admins.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel id="enroll-teacher-label">{t('enrollDialog.fields.teacher')}</InputLabel>
              <Select
                labelId="enroll-teacher-label"
                label={t('enrollDialog.fields.teacher')}
                value={teacherId}
                onChange={(event) => setTeacherId(event.target.value)}
              >
                <MenuItem value="">
                  <em>{t('common:misc.none')}</em>
                </MenuItem>
                {teachers.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common:actions.cancel')}
        </Button>
        <Button variant="contained" onClick={handleSubmit} loading={submitting} disabled={!courseId}>
          {t('enrollDialog.enroll')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

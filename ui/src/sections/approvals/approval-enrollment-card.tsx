import type { IEnrollmentItem, IEnrollmentStaff } from 'src/types/enrollment';

import { useState } from 'react';
import { Trans } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { fDateTime } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { acceptEnrollment, rejectEnrollment } from 'src/actions/enrollment';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { RejectReasonDialog } from './reject-reason-dialog';

// ----------------------------------------------------------------------

type Props = {
  enrollment: IEnrollmentItem;
  onChanged: () => void;
};

export function ApprovalEnrollmentCard({ enrollment, onChanged }: Props) {
  const { t } = useTranslate(['approvals', 'common']);

  const [accepting, setAccepting] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const isNew = enrollment.status === 'PENDING';
  const change = enrollment.pendingChange;
  const isCompletion = !!change?.status;

  const student = typeof enrollment.studentId === 'string' ? null : enrollment.studentId;
  const requestedBy = change?.requestedBy?.name;
  const requestedAt = change?.requestedAt;

  const staffName = (staff?: IEnrollmentStaff | null) =>
    staff?.name ?? t('enrollments.card.unassigned');

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await acceptEnrollment(enrollment.id);
      const msg = isNew
        ? t('enrollments.toast.enrollmentApproved')
        : isCompletion
          ? t('enrollments.toast.completionApproved')
          : t('enrollments.toast.changeApproved');
      toast.success(msg);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('enrollments.toast.approveFailed'));
    } finally {
      setAccepting(false);
    }
  };

  const handleReject = async (reason: string) => {
    try {
      await rejectEnrollment(enrollment.id, reason);
      const msg = isNew
        ? t('enrollments.toast.enrollmentRejected')
        : isCompletion
          ? t('enrollments.toast.completionRejected')
          : t('enrollments.toast.changeRejected');
      toast.success(msg);
      setRejectOpen(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('enrollments.toast.rejectFailed'));
    }
  };

  // For a staged change, show only the fields that actually differ (current → new).
  const adminChanged = !!change && (change.adminId?._id ?? null) !== (enrollment.adminId?._id ?? null);
  const teacherChanged =
    !!change && (change.teacherId?._id ?? null) !== (enrollment.teacherId?._id ?? null);

  const renderDiffRow = (label: string, from?: IEnrollmentStaff | null, to?: IEnrollmentStaff | null) => (
    <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
      <Typography variant="body2" sx={{ width: 72, color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.disabled', textDecoration: 'line-through' }}>
        {staffName(from)}
      </Typography>
      <Iconify icon="eva:arrow-forward-fill" width={16} sx={{ color: 'text.disabled' }} />
      <Typography variant="subtitle2">{staffName(to)}</Typography>
    </Box>
  );

  const badgeText = isNew
    ? t('enrollments.card.newEnrollment')
    : isCompletion
      ? t('enrollments.card.completionRequest')
      : t('enrollments.card.changeRequested');

  const rejectTitle = isNew
    ? t('rejectDialog.rejectEnrollment')
    : isCompletion
      ? t('rejectDialog.rejectCompletion')
      : t('rejectDialog.rejectChange');

  return (
    <>
      <Card sx={{ p: 3 }}>
        <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
          <Avatar
            variant="rounded"
            sx={{ width: 48, height: 48, bgcolor: 'primary.lighter', color: 'primary.main' }}
          >
            <Iconify icon="solar:notebook-bold-duotone" width={24} />
          </Avatar>

          <Box sx={{ flex: '1 1 auto' }}>
            <Typography variant="subtitle1">
              {enrollment.courseId?.name ?? t('enrollments.card.unknownCourse')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              {student?.name ?? t('enrollments.card.unknownStudent')}
              {student?.branchId?.name ? ` · ${student.branchId.name}` : ''}
            </Typography>
          </Box>

          <Label variant="soft" color={isNew ? 'warning' : isCompletion ? 'success' : 'info'}>
            {badgeText}
          </Label>
        </Box>

        <Divider sx={{ my: 2.5, borderStyle: 'dashed' }} />

        {isNew ? (
          <Stack spacing={1}>
            <Box sx={{ gap: 1, display: 'flex' }}>
              <Typography variant="body2" sx={{ width: 72, color: 'text.secondary' }}>
                {t('enrollments.card.admin')}
              </Typography>
              <Typography variant="subtitle2">{staffName(enrollment.adminId)}</Typography>
            </Box>
            <Box sx={{ gap: 1, display: 'flex' }}>
              <Typography variant="body2" sx={{ width: 72, color: 'text.secondary' }}>
                {t('enrollments.card.teacher')}
              </Typography>
              <Typography variant="subtitle2">{staffName(enrollment.teacherId)}</Typography>
            </Box>
          </Stack>
        ) : isCompletion ? (
          <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
            <Iconify icon="solar:check-circle-bold" sx={{ color: 'success.main' }} />
            <Typography variant="body2">
              <Trans
                i18nKey="enrollments.card.completionExplain"
                ns="approvals"
                components={{ strong: <strong /> }}
              />
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1}>
            {adminChanged &&
              renderDiffRow(t('enrollments.card.admin'), enrollment.adminId, change?.adminId)}
            {teacherChanged &&
              renderDiffRow(t('enrollments.card.teacher'), enrollment.teacherId, change?.teacherId)}
            {!adminChanged && !teacherChanged && (
              <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                {t('enrollments.card.reassignmentRequested')}
              </Typography>
            )}
          </Stack>
        )}

        <Typography variant="caption" sx={{ mt: 2, display: 'block', color: 'text.disabled' }}>
          {requestedBy
            ? t('enrollments.card.requestedBy', { name: requestedBy })
            : t('enrollments.card.requested')}
          {requestedAt ? ` · ${fDateTime(requestedAt)}` : ''}
        </Typography>

        <Box sx={{ mt: 2.5, gap: 1, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            color="success"
            startIcon={<Iconify icon="solar:check-circle-bold" />}
            loading={accepting}
            onClick={handleAccept}
          >
            {t('common:actions.approve')}
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<Iconify icon="solar:close-circle-bold" />}
            disabled={accepting}
            onClick={() => setRejectOpen(true)}
          >
            {t('common:actions.reject')}
          </Button>
        </Box>
      </Card>

      <RejectReasonDialog
        open={rejectOpen}
        title={rejectTitle}
        onClose={() => setRejectOpen(false)}
        onConfirm={handleReject}
      />
    </>
  );
}

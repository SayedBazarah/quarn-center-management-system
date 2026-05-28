import type { IEnrollmentItem, IEnrollmentStaff } from 'src/types/enrollment';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { fDateTime } from 'src/utils/format-time';

import { acceptEnrollment, rejectEnrollment } from 'src/actions/enrollment';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { RejectReasonDialog } from './reject-reason-dialog';

// ----------------------------------------------------------------------

const staffName = (staff?: IEnrollmentStaff | null) => staff?.name ?? 'Unassigned';

type Props = {
  enrollment: IEnrollmentItem;
  onChanged: () => void;
};

export function ApprovalEnrollmentCard({ enrollment, onChanged }: Props) {
  const [accepting, setAccepting] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const isNew = enrollment.status === 'PENDING';
  const change = enrollment.pendingChange;
  const isCompletion = !!change?.status;

  const student = typeof enrollment.studentId === 'string' ? null : enrollment.studentId;
  const requestedBy = change?.requestedBy?.name;
  const requestedAt = change?.requestedAt;

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await acceptEnrollment(enrollment.id);
      toast.success(isNew ? 'Enrollment approved' : isCompletion ? 'Completion approved' : 'Change approved');
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve');
    } finally {
      setAccepting(false);
    }
  };

  const handleReject = async (reason: string) => {
    try {
      await rejectEnrollment(enrollment.id, reason);
      toast.success(isNew ? 'Enrollment rejected' : isCompletion ? 'Completion rejected' : 'Change rejected');
      setRejectOpen(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject');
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
              {enrollment.courseId?.name ?? 'Unknown course'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              {student?.name ?? 'Unknown student'}
              {student?.branchId?.name ? ` · ${student.branchId.name}` : ''}
            </Typography>
          </Box>

          <Label variant="soft" color={isNew ? 'warning' : isCompletion ? 'success' : 'info'}>
            {isNew ? 'New enrollment' : isCompletion ? 'Completion request' : 'Change requested'}
          </Label>
        </Box>

        <Divider sx={{ my: 2.5, borderStyle: 'dashed' }} />

        {isNew ? (
          <Stack spacing={1}>
            <Box sx={{ gap: 1, display: 'flex' }}>
              <Typography variant="body2" sx={{ width: 72, color: 'text.secondary' }}>
                Admin
              </Typography>
              <Typography variant="subtitle2">{staffName(enrollment.adminId)}</Typography>
            </Box>
            <Box sx={{ gap: 1, display: 'flex' }}>
              <Typography variant="body2" sx={{ width: 72, color: 'text.secondary' }}>
                Teacher
              </Typography>
              <Typography variant="subtitle2">{staffName(enrollment.teacherId)}</Typography>
            </Box>
          </Stack>
        ) : isCompletion ? (
          <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
            <Iconify icon="solar:check-circle-bold" sx={{ color: 'success.main' }} />
            <Typography variant="body2">
              Mark this enrollment as <strong>completed</strong>. Rejecting leaves it active.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={1}>
            {adminChanged && renderDiffRow('Admin', enrollment.adminId, change?.adminId)}
            {teacherChanged && renderDiffRow('Teacher', enrollment.teacherId, change?.teacherId)}
            {!adminChanged && !teacherChanged && (
              <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                Reassignment requested.
              </Typography>
            )}
          </Stack>
        )}

        <Typography variant="caption" sx={{ mt: 2, display: 'block', color: 'text.disabled' }}>
          {requestedBy ? `Requested by ${requestedBy}` : 'Requested'}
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
            Approve
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<Iconify icon="solar:close-circle-bold" />}
            disabled={accepting}
            onClick={() => setRejectOpen(true)}
          >
            Reject
          </Button>
        </Box>
      </Card>

      <RejectReasonDialog
        open={rejectOpen}
        title={isNew ? 'Reject enrollment' : isCompletion ? 'Reject completion request' : 'Reject change'}
        onClose={() => setRejectOpen(false)}
        onConfirm={handleReject}
      />
    </>
  );
}

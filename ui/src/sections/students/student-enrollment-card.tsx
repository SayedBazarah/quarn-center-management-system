import type { LabelColor } from 'src/components/label';
import type { IStudentOption } from 'src/types/student';
import type { IEnrollmentItem, IEnrollmentStaff, EnrollmentStatus } from 'src/types/enrollment';

import { Trans } from 'react-i18next';
import { useMemo, useState } from 'react';
import { useBoolean, usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import Tooltip from '@mui/material/Tooltip';
import Divider from '@mui/material/Divider';
import MenuList from '@mui/material/MenuList';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import FormControl from '@mui/material/FormControl';

import { fDate, fDateTime } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { deleteEnrollment, updateEnrollment, addEnrollmentNote } from 'src/actions/enrollment';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { CustomPopover } from 'src/components/custom-popover';

import { usePermissions } from 'src/auth/hooks';

import { getLateBadge } from './enrollment-utils';

// ----------------------------------------------------------------------

function statusColor(status: EnrollmentStatus): LabelColor {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'COMPLETED':
      return 'info';
    case 'PENDING':
      return 'warning';
    case 'DROPPED':
    case 'REJECTED':
      return 'error';
    default:
      return 'default';
  }
}

type Props = {
  enrollment: IEnrollmentItem;
  admins: IStudentOption[];
  teachers: IStudentOption[];
  onChanged: () => void;
};

export function StudentEnrollmentCard({ enrollment, admins, teachers, onChanged }: Props) {
  const { t } = useTranslate(['students', 'common']);

  const STATUS_ACTIONS: { value: EnrollmentStatus; label: string; icon: string }[] = [
    { value: 'ACTIVE', label: t('enrollmentCard.actions.markActive'), icon: 'solar:play-circle-bold' },
    { value: 'COMPLETED', label: t('enrollmentCard.actions.markCompleted'), icon: 'solar:check-circle-bold' },
    { value: 'DROPPED', label: t('enrollmentCard.actions.markDropped'), icon: 'solar:close-circle-bold' },
  ];

  const menuActions = usePopover();
  const confirmDialog = useBoolean();

  const { has } = usePermissions();
  // A rejected enrollment is terminal/read-only: no admin/teacher or status
  // changes (only notes stay, as history, and an approver may still un-enroll it).
  const isRejected = enrollment.status === 'REJECTED';
  // Approvers (Admin/Owner) change status/un-enroll directly. Anyone with
  // UPDATE.ENROLLMENT may change the assignment — for a Supervisor that's staged
  // for approval; for an approver it applies immediately.
  const isApprover = has('ACCEPT.ENROLLMENT');
  const canEditAssignment = has('UPDATE.ENROLLMENT') && !isRejected;
  const canDelete = has('DELETE.ENROLLMENT');
  // Approvers can change status from the menu, except on a terminal rejected one.
  const showStatusActions = isApprover && !isRejected;
  // A non-approver (Supervisor) can REQUEST completion of an active enrollment;
  // it's staged for approval. Hidden once a change is already pending.
  const canRequestComplete =
    !isApprover &&
    canEditAssignment &&
    enrollment.status === 'ACTIVE' &&
    !enrollment.pendingChange;
  const showMenu = showStatusActions || canDelete || canRequestComplete;

  const [noteText, setNoteText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [assigning, setAssigning] = useState(false);

  // Live "days until late" badge — only meaningful while active. Considers
  // the course duration so a long-past enrollment shows "overdue" instead of
  // an indefinite forward-rolling monthly countdown.
  const lateInfo =
    enrollment.status === 'ACTIVE'
      ? getLateBadge(enrollment.startDate, enrollment.courseId)
      : null;
  const lateLabel = lateInfo
    ? t(`enrollmentCard.lateBadge.${lateInfo.kind}`, { days: lateInfo.days ?? 0 })
    : '';
  const lateTooltip = lateInfo
    ? lateInfo.kind === 'startsIn'
      ? t('enrollmentCard.lateBadge.tooltipStartsOn', { date: enrollment.startDate })
      : lateInfo.kind === 'overdueDays' ||
          lateInfo.kind === 'overdueMonths' ||
          lateInfo.kind === 'overdueYears'
        ? t('enrollmentCard.lateBadge.tooltipOverdue', { date: lateInfo.endDate ?? '' })
        : t('enrollmentCard.lateBadge.tooltipNextDue', { date: lateInfo.nextDueDate ?? '' })
    : '';

  // The dropdowns are scoped to the student's branch, but whoever is already
  // assigned must stay selectable even if they're outside that branch (e.g.
  // assigned before moving branches) — otherwise the Select value won't resolve.
  const withAssigned = (options: IStudentOption[], current?: IEnrollmentStaff | null) =>
    !current?._id || options.some((o) => o.value === current._id)
      ? options
      : [...options, { value: current._id, label: current.name }];
  const adminOptions = useMemo(
    () => withAssigned(admins, enrollment.adminId),
    [admins, enrollment.adminId]
  );
  const teacherOptions = useMemo(
    () => withAssigned(teachers, enrollment.teacherId),
    [teachers, enrollment.teacherId]
  );

  const handleAddNote = async () => {
    const text = noteText.trim();
    if (!text) return;
    setSubmitting(true);
    try {
      await addEnrollmentNote(enrollment.id, text);
      setNoteText('');
      toast.success(t('enrollmentCard.toast.noteAdded'));
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('enrollmentCard.toast.noteFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetStatus = async (status: EnrollmentStatus) => {
    menuActions.onClose();
    if (status === enrollment.status) return;
    try {
      await updateEnrollment(enrollment.id, { status });
      // A non-approver's status change is a request staged for approval.
      toast.success(
        isApprover
          ? t('enrollmentCard.toast.updated')
          : t('enrollmentCard.toast.completionRequested')
      );
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('enrollmentCard.toast.updateFailed'));
    }
  };

  // Changing admin/teacher auto-creates a system note on the backend.
  const handleAssign = async (field: 'adminId' | 'teacherId', value: string) => {
    setAssigning(true);
    try {
      await updateEnrollment(enrollment.id, { [field]: value || null });
      // A non-approver's change to a live enrollment is staged for approval.
      const staged = !isApprover && enrollment.status === 'ACTIVE';
      toast.success(
        staged
          ? t('enrollmentCard.toast.changeRequested')
          : field === 'adminId'
            ? t('enrollmentCard.toast.adminUpdated')
            : t('enrollmentCard.toast.teacherUpdated')
      );
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('enrollmentCard.toast.updateFailed'));
    } finally {
      setAssigning(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteEnrollment(enrollment.id);
      toast.success(t('enrollmentCard.toast.removed'));
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('enrollmentCard.toast.deleteFailed'));
    } finally {
      confirmDialog.onFalse();
    }
  };

  const renderMenu = () => (
    <CustomPopover
      open={menuActions.open}
      anchorEl={menuActions.anchorEl}
      onClose={menuActions.onClose}
      slotProps={{ arrow: { placement: 'right-top' } }}
    >
      <MenuList>
        {showStatusActions &&
          STATUS_ACTIONS.filter((action) => action.value !== enrollment.status).map((action) => (
            <MenuItem key={action.value} onClick={() => handleSetStatus(action.value)}>
              <Iconify icon={action.icon as any} />
              {action.label}
            </MenuItem>
          ))}
        {canRequestComplete && (
          <MenuItem onClick={() => handleSetStatus('COMPLETED')}>
            <Iconify icon="solar:check-circle-bold" />
            {t('enrollmentCard.actions.requestCompletion')}
          </MenuItem>
        )}
        {canDelete && (
          <MenuItem
            onClick={() => {
              confirmDialog.onTrue();
              menuActions.onClose();
            }}
            sx={{ color: 'error.main' }}
          >
            <Iconify icon="solar:trash-bin-trash-bold" />
            {t('enrollmentCard.actions.unenroll')}
          </MenuItem>
        )}
      </MenuList>
    </CustomPopover>
  );

  return (
    <Card sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
        <Avatar
          variant="rounded"
          sx={{ width: 48, height: 48, bgcolor: 'primary.lighter', color: 'primary.main' }}
        >
          <Iconify icon="solar:notebook-bold-duotone" width={24} />
        </Avatar>

        <Box sx={{ flex: '1 1 auto' }}>
          <Typography variant="subtitle1">{enrollment.courseId?.name ?? t('enrollmentCard.unknownCourse')}</Typography>
          <Typography variant="caption" sx={{ color: 'text.disabled' }}>
            {t('enrollmentCard.starts', { date: fDate(enrollment.startDate) })}
          </Typography>
        </Box>

        {lateInfo && (
          <Tooltip title={lateTooltip} arrow>
            <Box component="span" sx={{ display: 'inline-flex' }}>
              <Label
                variant="soft"
                color={lateInfo.color}
                startIcon={<Iconify icon="solar:clock-circle-bold" />}
              >
                {lateLabel}
              </Label>
            </Box>
          </Tooltip>
        )}

        {enrollment.pendingChange && (
          <Tooltip
            title={
              enrollment.pendingChange.status
                ? t('enrollmentCard.completionPendingTip')
                : t('enrollmentCard.changePendingTip')
            }
            arrow
          >
            <Box component="span" sx={{ display: 'inline-flex' }}>
              <Label variant="soft" color="info" startIcon={<Iconify icon="solar:clock-circle-bold" />}>
                {enrollment.pendingChange.status ? t('enrollmentCard.completionPending') : t('enrollmentCard.changePending')}
              </Label>
            </Box>
          </Tooltip>
        )}

        <Label variant="soft" color={statusColor(enrollment.status)}>
          {enrollment.status}
        </Label>

        {showMenu && (
          <IconButton color={menuActions.open ? 'inherit' : 'default'} onClick={menuActions.onOpen}>
            <Iconify icon="eva:more-vertical-fill" />
          </IconButton>
        )}
      </Box>

      <Divider sx={{ my: 2.5, borderStyle: 'dashed' }} />

      {/* Assignment — changeable any time; changes are auto-logged as system notes */}
      <Box
        sx={{
          gap: 2,
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
        }}
      >
        <FormControl fullWidth size="small" disabled={assigning || !canEditAssignment}>
          <InputLabel id={`admin-${enrollment.id}`}>{t('enrollDialog.fields.admin')}</InputLabel>
          <Select
            labelId={`admin-${enrollment.id}`}
            label={t('enrollDialog.fields.admin')}
            value={enrollment.adminId?._id ?? ''}
            onChange={(event) => handleAssign('adminId', event.target.value)}
          >
            <MenuItem value="">
              <em>{t('common:misc.unassigned')}</em>
            </MenuItem>
            {adminOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl fullWidth size="small" disabled={assigning || !canEditAssignment}>
          <InputLabel id={`teacher-${enrollment.id}`}>{t('enrollDialog.fields.teacher')}</InputLabel>
          <Select
            labelId={`teacher-${enrollment.id}`}
            label={t('enrollDialog.fields.teacher')}
            value={enrollment.teacherId?._id ?? ''}
            onChange={(event) => handleAssign('teacherId', event.target.value)}
          >
            <MenuItem value="">
              <em>{t('common:misc.unassigned')}</em>
            </MenuItem>
            {teacherOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {isRejected && (
        <Typography variant="caption" sx={{ mt: 1.5, display: 'block', color: 'text.disabled', fontStyle: 'italic' }}>
          {t('enrollmentCard.rejected')}
        </Typography>
      )}

      <Divider sx={{ my: 2.5, borderStyle: 'dashed' }} />

      {/* Notes */}
      <Typography variant="subtitle2" sx={{ mb: 2 }}>
        {t('enrollmentCard.notes.count', { count: enrollment.notes.length })}
      </Typography>

      <Stack spacing={2.5}>
        {enrollment.notes.length === 0 ? (
          <Typography variant="body2" sx={{ color: 'text.disabled' }}>
            {t('enrollmentCard.notes.empty')}
          </Typography>
        ) : (
          enrollment.notes
            .slice()
            .reverse()
            .map((note) =>
              note.system ? (
                <Box
                  key={note._id}
                  sx={{ gap: 1, display: 'flex', alignItems: 'center', color: 'text.secondary' }}
                >
                  <Iconify icon="solar:clock-circle-outline" width={18} sx={{ flexShrink: 0 }} />
                  <Typography variant="caption" sx={{ fontStyle: 'italic' }}>
                    {note.text}
                    {note.authorId?.name ? ` — ${note.authorId.name}` : ''} · {fDateTime(note.createdAt)}
                  </Typography>
                </Box>
              ) : (
                <Box key={note._id} sx={{ gap: 1.5, display: 'flex' }}>
                  <Avatar sx={{ width: 32, height: 32, fontSize: 14 }}>
                    {(note.authorId?.name ?? '?').charAt(0).toUpperCase()}
                  </Avatar>
                  <Box sx={{ flex: '1 1 auto' }}>
                    <Box sx={{ gap: 1, display: 'flex', alignItems: 'baseline', flexWrap: 'wrap' }}>
                      <Typography variant="subtitle2">{note.authorId?.name ?? t('common:misc.unknown')}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                        {fDateTime(note.createdAt)}
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'pre-wrap' }}>
                      {note.text}
                    </Typography>
                  </Box>
                </Box>
              )
            )
        )}
      </Stack>

      {/* Add note */}
      <Box sx={{ mt: 3, gap: 1, display: 'flex', alignItems: 'flex-start' }}>
        <TextField
          fullWidth
          size="small"
          multiline
          maxRows={4}
          placeholder={t('enrollmentCard.notes.placeholder')}
          value={noteText}
          onChange={(event) => setNoteText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) handleAddNote();
          }}
        />
        <Button
          variant="contained"
          onClick={handleAddNote}
          loading={submitting}
          disabled={!noteText.trim()}
          sx={{ flexShrink: 0 }}
        >
          {t('common:actions.addNote')}
        </Button>
      </Box>

      {renderMenu()}

      <ConfirmDialog
        open={confirmDialog.value}
        onClose={confirmDialog.onFalse}
        title={t('enrollmentCard.actions.unenroll')}
        content={
          <Trans
            i18nKey="enrollmentCard.unenrollConfirm"
            ns="students"
            values={{ course: enrollment.courseId?.name ?? '' }}
            components={{ strong: <strong /> }}
          />
        }
        action={
          <Button variant="contained" color="error" onClick={handleDelete}>
            {t('enrollmentCard.actions.unenroll')}
          </Button>
        }
      />
    </Card>
  );
}

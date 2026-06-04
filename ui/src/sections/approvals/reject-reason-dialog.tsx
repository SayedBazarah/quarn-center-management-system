import { useState } from 'react';

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useTranslate } from 'src/locales';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  title?: string;
  label?: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
};

/** Collects a required reason, then calls `onConfirm`. Used to reject items. */
export function RejectReasonDialog({ open, title, label, onClose, onConfirm }: Props) {
  const { t } = useTranslate(['approvals', 'common']);

  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    if (submitting) return;
    setReason('');
    onClose();
  };

  const handleConfirm = async () => {
    const value = reason.trim();
    if (!value) return;
    setSubmitting(true);
    try {
      await onConfirm(value);
      setReason('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>{title ?? t('rejectDialog.title')}</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={2}
          maxRows={4}
          margin="dense"
          label={label ?? t('rejectDialog.reason')}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={t('rejectDialog.placeholder')}
        />
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={handleClose} disabled={submitting}>
          {t('common:actions.cancel')}
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleConfirm}
          loading={submitting}
          disabled={!reason.trim()}
        >
          {t('common:actions.reject')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// Collect a student's one-time registration fee.
import type { PaymentMethod } from 'src/types/payment';

import { Trans } from 'react-i18next';
import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useTranslate } from 'src/locales';
import { collectRegistration } from 'src/actions/payment';

import { toast } from 'src/components/snackbar';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  studentId: string;
  studentName: string;
  /** The student's shift registrationFee — the default amount. */
  fee: number;
};

export function RegistrationCollectDialog({
  open,
  onClose,
  onSuccess,
  studentId,
  studentName,
  fee,
}: Props) {
  const { t } = useTranslate(['subscriptions', 'common']);

  const METHODS: { value: PaymentMethod; label: string }[] = [
    { value: 'CASH', label: t('common:paymentMethods.cash') },
    { value: 'CARD', label: t('common:paymentMethods.CARD') },
    { value: 'TRANSFER', label: t('common:paymentMethods.bankTransfer') },
    { value: 'OTHER', label: t('common:paymentMethods.OTHER') },
  ];

  const [amount, setAmount] = useState<string>(String(fee));
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setAmount(String(fee));
      setMethod('CASH');
      setNote('');
    }
  }, [open, fee]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await collectRegistration({
        studentId,
        amount: amount === '' ? undefined : Number(amount),
        method,
        note: note.trim() || undefined,
      });
      toast.success(t('collectRegistrationDialog.toast.collected'));
      onSuccess();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : t('collectRegistrationDialog.toast.failed'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog fullWidth maxWidth="xs" open={open} onClose={onClose}>
      <DialogTitle sx={{ pb: 2 }}>{t('collectRegistrationDialog.title')}</DialogTitle>

      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Alert severity="info" sx={{ mb: 0 }}>
            <Trans
              i18nKey="collectRegistrationDialog.intro"
              ns="subscriptions"
              values={{ name: studentName }}
              components={{ strong: <strong /> }}
            />
          </Alert>

          <TextField
            fullWidth
            type="number"
            label={t('common:fields.amount')}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            helperText={t('collectRegistrationDialog.amountHelper', {
              fee: fee.toLocaleString(),
            })}
            slotProps={{ htmlInput: { min: 0 } }}
          />

          <FormControl fullWidth>
            <InputLabel id="reg-collect-method-label">
              {t('common:fields.paymentMethod')}
            </InputLabel>
            <Select
              labelId="reg-collect-method-label"
              label={t('common:fields.paymentMethod')}
              value={method}
              onChange={(event) => setMethod(event.target.value as PaymentMethod)}
            >
              {METHODS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            multiline
            minRows={2}
            label={t('collectDialog.fields.note')}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Box>
      </DialogContent>

      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common:actions.cancel')}
        </Button>
        <Button variant="contained" onClick={handleSubmit} loading={submitting}>
          {t('common:actions.collect')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

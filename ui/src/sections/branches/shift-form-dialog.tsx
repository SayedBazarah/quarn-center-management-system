import type { IShiftItem } from 'src/types/branch';

import * as zod from 'zod';
import { useForm } from 'react-hook-form';
import { useMemo, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';
import { createShift, updateShift } from 'src/actions/branch';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { CURRENCY } from './utils';

// ----------------------------------------------------------------------

export type ShiftFormSchemaType = {
  name: string;
  startTime?: string;
  endTime?: string;
  registrationFee: number;
  subscriptionFee: number;
  isActive: boolean;
};

type ShiftFormInput = {
  name: string;
  startTime?: string;
  endTime?: string;
  // `Field.Text type="number"` stores a string; zod.coerce.number() accepts unknown.
  registrationFee: unknown;
  subscriptionFee: unknown;
  isActive: boolean;
};

const emptyValues: ShiftFormSchemaType = {
  name: '',
  startTime: '',
  endTime: '',
  registrationFee: 0,
  subscriptionFee: 0,
  isActive: true,
};

function toFormValues(shift?: IShiftItem): ShiftFormSchemaType {
  if (!shift) return emptyValues;
  return {
    name: shift.name ?? '',
    startTime: shift.startTime ?? '',
    endTime: shift.endTime ?? '',
    registrationFee: shift.registrationFee ?? 0,
    subscriptionFee: shift.subscriptionFee ?? 0,
    isActive: shift.isActive,
  };
}

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  branchId: string;
  currentShift?: IShiftItem;
};

export function ShiftFormDialog({ open, onClose, onSuccess, branchId, currentShift }: Props) {
  const { t } = useTranslate(['branches', 'common']);

  const isEdit = !!currentShift;

  const defaultValues = useMemo(() => toFormValues(currentShift), [currentShift]);

  const ShiftFormSchema = useMemo(() => {
    const timeField = zod
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: t('shiftDialog.validation.timeFormat') })
      .or(zod.literal(''))
      .optional();

    return zod.object({
      name: zod.string().min(2, { error: t('shiftDialog.validation.nameMin') }),
      startTime: timeField,
      endTime: timeField,
      // `Field.Text type="number"` stores a string; coerce it to a number on parse.
      registrationFee: zod.coerce.number().min(0, { error: t('shiftDialog.validation.feeMin') }),
      subscriptionFee: zod.coerce.number().min(0, { error: t('shiftDialog.validation.feeMin') }),
      isActive: zod.boolean(),
    });
  }, [t]);

  const methods = useForm<ShiftFormInput, any, ShiftFormSchemaType>({
    mode: 'onSubmit',
    resolver: zodResolver(ShiftFormSchema),
    defaultValues,
  });

  const {
    reset,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    if (open) reset(defaultValues);
  }, [open, reset, defaultValues]);

  const handleClose = () => {
    reset(defaultValues);
    onClose();
  };

  const onSubmit = handleSubmit(async (data) => {
    try {
      if (isEdit) {
        await updateShift(branchId, currentShift!._id, data);
        toast.success(t('shiftDialog.toast.updated'));
      } else {
        await createShift(branchId, data);
        toast.success(t('shiftDialog.toast.created'));
      }
      onSuccess();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isEdit
            ? t('shiftDialog.toast.updateFailed')
            : t('shiftDialog.toast.createFailed')
      );
    }
  });

  return (
    <Dialog fullWidth maxWidth="sm" open={open} onClose={handleClose}>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 2 }}>
          {isEdit ? t('shiftDialog.titleEdit') : t('shiftDialog.titleNew')}
        </DialogTitle>

        <DialogContent sx={{ typography: 'body2' }}>
          <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
            <Field.Text
              name="name"
              label={t('shiftDialog.fields.name')}
              placeholder={t('shiftDialog.placeholders.name')}
            />

            <Box
              sx={{
                gap: 2,
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
              }}
            >
              <Field.Text
                name="startTime"
                label={t('common:fields.startTime')}
                placeholder={t('shiftDialog.placeholders.startTime')}
              />
              <Field.Text
                name="endTime"
                label={t('common:fields.endTime')}
                placeholder={t('shiftDialog.placeholders.endTime')}
              />
            </Box>

            <Box
              sx={{
                gap: 2,
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
              }}
            >
              <Field.Text
                name="registrationFee"
                label={t('common:fields.registrationFee')}
                type="number"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start">{CURRENCY}</InputAdornment>,
                  },
                }}
              />
              <Field.Text
                name="subscriptionFee"
                label={t('common:fields.monthlyFee')}
                type="number"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start">{CURRENCY}</InputAdornment>,
                  },
                }}
              />
            </Box>

            <Field.Switch name="isActive" label={t('shiftDialog.fields.active')} />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={handleClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {isEdit ? t('common:actions.saveChanges') : t('shiftDialog.create')}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}

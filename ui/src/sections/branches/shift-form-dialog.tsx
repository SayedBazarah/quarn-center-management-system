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

import { createShift, updateShift } from 'src/actions/branch';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { CURRENCY } from './utils';

// ----------------------------------------------------------------------

const timeField = zod
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: 'Expected HH:mm (24h)' })
  .or(zod.literal(''))
  .optional();

export const ShiftFormSchema = zod.object({
  name: zod.string().min(2, { error: 'Name must be at least 2 characters' }),
  startTime: timeField,
  endTime: timeField,
  // `Field.Text type="number"` stores a string; coerce it to a number on parse.
  registrationFee: zod.coerce.number().min(0, { error: 'Must be 0 or more' }),
  subscriptionFee: zod.coerce.number().min(0, { error: 'Must be 0 or more' }),
  isActive: zod.boolean(),
});

export type ShiftFormSchemaType = zod.output<typeof ShiftFormSchema>;
type ShiftFormInput = zod.input<typeof ShiftFormSchema>;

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
  const isEdit = !!currentShift;

  const defaultValues = useMemo(() => toFormValues(currentShift), [currentShift]);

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
        toast.success('Shift updated!');
      } else {
        await createShift(branchId, data);
        toast.success('Shift created!');
      }
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${isEdit ? 'update' : 'create'} shift`);
    }
  });

  return (
    <Dialog fullWidth maxWidth="sm" open={open} onClose={handleClose}>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 2 }}>{isEdit ? 'Edit shift' : 'New shift'}</DialogTitle>

        <DialogContent sx={{ typography: 'body2' }}>
          <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
            <Field.Text name="name" label="Shift name" placeholder="e.g. Morning" />

            <Box
              sx={{
                gap: 2,
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
              }}
            >
              <Field.Text name="startTime" label="Start time" placeholder="08:00" />
              <Field.Text name="endTime" label="End time" placeholder="11:00" />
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
                label="Registration fee"
                type="number"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start">{CURRENCY}</InputAdornment>,
                  },
                }}
              />
              <Field.Text
                name="subscriptionFee"
                label="Monthly fee"
                type="number"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start">{CURRENCY}</InputAdornment>,
                  },
                }}
              />
            </Box>

            <Field.Switch name="isActive" label="Active shift" />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create shift'}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}

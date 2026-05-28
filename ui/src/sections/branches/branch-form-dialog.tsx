import type { IBranchItem } from 'src/types/branch';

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

import { useTranslate } from 'src/locales';
import { createBranch, updateBranch } from 'src/actions/branch';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

// ----------------------------------------------------------------------

export type BranchFormSchemaType = {
  name: string;
  address?: string;
  phone?: string;
  isActive: boolean;
};

const emptyValues: BranchFormSchemaType = { name: '', address: '', phone: '', isActive: true };

function toFormValues(branch?: IBranchItem): BranchFormSchemaType {
  if (!branch) return emptyValues;
  return {
    name: branch.name ?? '',
    address: branch.address ?? '',
    phone: branch.phone ?? '',
    isActive: branch.isActive,
  };
}

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentBranch?: IBranchItem;
};

export function BranchFormDialog({ open, onClose, onSuccess, currentBranch }: Props) {
  const { t } = useTranslate(['branches', 'common']);

  const isEdit = !!currentBranch;

  const defaultValues = useMemo(() => toFormValues(currentBranch), [currentBranch]);

  const BranchFormSchema = useMemo(
    () =>
      zod.object({
        name: zod.string().min(2, { error: t('dialog.validation.nameMin') }),
        address: zod.string().optional(),
        phone: zod.string().optional(),
        isActive: zod.boolean(),
      }),
    [t]
  );

  const methods = useForm<BranchFormSchemaType>({
    mode: 'onSubmit',
    resolver: zodResolver(BranchFormSchema),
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
        await updateBranch(currentBranch!.id, data);
        toast.success(t('dialog.toast.updated'));
      } else {
        await createBranch(data);
        toast.success(t('dialog.toast.created'));
      }
      onSuccess();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isEdit
            ? t('dialog.toast.updateFailed')
            : t('dialog.toast.createFailed')
      );
    }
  });

  return (
    <Dialog fullWidth maxWidth="sm" open={open} onClose={handleClose}>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 2 }}>
          {isEdit ? t('dialog.titleEdit') : t('dialog.titleNew')}
        </DialogTitle>

        <DialogContent sx={{ typography: 'body2' }}>
          <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
            <Field.Text name="name" label={t('dialog.fields.name')} />
            <Field.Text
              name="address"
              label={`${t('common:fields.address')} ${t('common:misc.optional')}`}
            />
            <Field.Text
              name="phone"
              label={`${t('common:fields.phoneNumber')} ${t('common:misc.optional')}`}
            />
            <Field.Switch name="isActive" label={t('dialog.fields.active')} />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={handleClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {isEdit ? t('common:actions.saveChanges') : t('dialog.create')}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}

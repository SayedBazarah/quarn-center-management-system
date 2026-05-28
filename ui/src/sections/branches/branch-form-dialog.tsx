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

import { createBranch, updateBranch } from 'src/actions/branch';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

// ----------------------------------------------------------------------

export const BranchFormSchema = zod.object({
  name: zod.string().min(2, { error: 'Name must be at least 2 characters' }),
  address: zod.string().optional(),
  phone: zod.string().optional(),
  isActive: zod.boolean(),
});

export type BranchFormSchemaType = zod.infer<typeof BranchFormSchema>;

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
  const isEdit = !!currentBranch;

  const defaultValues = useMemo(() => toFormValues(currentBranch), [currentBranch]);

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
        toast.success('Branch updated!');
      } else {
        await createBranch(data);
        toast.success('Branch created!');
      }
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${isEdit ? 'update' : 'create'} branch`);
    }
  });

  return (
    <Dialog fullWidth maxWidth="sm" open={open} onClose={handleClose}>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 2 }}>{isEdit ? 'Edit branch' : 'New branch'}</DialogTitle>

        <DialogContent sx={{ typography: 'body2' }}>
          <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
            <Field.Text name="name" label="Branch name" />
            <Field.Text name="address" label="Address (optional)" />
            <Field.Text name="phone" label="Phone number (optional)" />
            <Field.Switch name="isActive" label="Active branch" />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create branch'}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}

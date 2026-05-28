import type { IUserItem, IUserOption } from 'src/types/user';

import * as zod from 'zod';
import { useForm } from 'react-hook-form';
import { useMemo, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { createUser, updateUser, useUserFormOptions } from 'src/actions/user';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { GENDER_OPTIONS } from './utils';

// ----------------------------------------------------------------------

const strongPassword = zod
  .string()
  .min(8, { error: 'Password must be at least 8 characters' })
  .refine((p) => /[a-z]/.test(p), { error: 'Must contain a lowercase letter' })
  .refine((p) => /[A-Z]/.test(p), { error: 'Must contain an uppercase letter' })
  .refine((p) => /\d/.test(p), { error: 'Must contain a number' });

function makeSchema(isEdit: boolean) {
  return zod.object({
    name: zod.string().min(3, { error: 'Name must be at least 3 characters' }),
    username: zod
      .string()
      .min(3, { error: 'Username must be at least 3 characters' })
      .regex(/^[a-z0-9_.]+$/, { error: 'Lowercase letters, numbers, _ and . only' }),
    // On edit, blank means "keep current"; otherwise it must be strong.
    password: isEdit ? zod.union([zod.literal(''), strongPassword]).optional() : strongPassword,
    email: zod.string().optional(),
    phone: zod.string().optional(),
    nationalId: zod.string().optional(),
    gender: zod.string().optional(),
    roleId: zod.string().min(1, { error: 'Role is required' }),
    branchIds: zod.array(zod.string()),
    isActive: zod.boolean(),
  });
}

export type UserFormSchemaType = zod.infer<ReturnType<typeof makeSchema>>;

const emptyValues: UserFormSchemaType = {
  name: '',
  username: '',
  password: '',
  email: '',
  phone: '',
  nationalId: '',
  gender: '',
  roleId: '',
  branchIds: [],
  isActive: true,
};

function toFormValues(user?: IUserItem): UserFormSchemaType {
  if (!user) return emptyValues;
  return {
    name: user.name ?? '',
    username: user.username ?? '',
    password: '',
    email: user.email ?? '',
    phone: user.phone ?? '',
    nationalId: user.nationalId ?? '',
    gender: user.gender ?? '',
    roleId: user.roleId?._id ?? '',
    branchIds: user.branchIds?.map((b) => b._id) ?? [],
    isActive: user.isActive,
  };
}

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** When provided, the dialog edits this user (PATCH); otherwise it creates one (POST). */
  currentUser?: IUserItem;
};

export function UserFormDialog({ open, onClose, onSuccess, currentUser }: Props) {
  const isEdit = !!currentUser;

  const { roles, branches } = useUserFormOptions(open);

  const defaultValues = useMemo(() => toFormValues(currentUser), [currentUser]);
  const schema = useMemo(() => makeSchema(isEdit), [isEdit]);

  const methods = useForm<UserFormSchemaType>({
    mode: 'onSubmit',
    resolver: zodResolver(schema),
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
    const payload = {
      ...data,
      gender: (data.gender as 'MALE' | 'FEMALE' | '') || undefined,
    };
    try {
      if (isEdit) {
        await updateUser(currentUser!.id, payload);
        toast.success('User updated!');
      } else {
        await createUser(payload);
        toast.success('User created!');
      }
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${isEdit ? 'update' : 'create'} user`);
    }
  });

  const branchOptions: IUserOption[] = branches;

  return (
    <Dialog fullWidth maxWidth="md" open={open} onClose={handleClose}>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 2 }}>{isEdit ? 'Edit user' : 'New user'}</DialogTitle>

        <DialogContent sx={{ typography: 'body2' }}>
          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            Account
          </Typography>

          <Box
            sx={{
              rowGap: 3,
              columnGap: 2,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
            }}
          >
            <Field.Text name="name" label="Full name" />
            <Field.Text name="username" label="Username" disabled={isEdit} />
            <Field.Text
              name="password"
              label={isEdit ? 'New password (leave blank to keep)' : 'Password'}
              type="password"
            />
            <Field.Select name="roleId" label="Role">
              {roles.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Field.Select>
          </Box>

          <Divider sx={{ my: 3, borderStyle: 'dashed' }} />

          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            Contact & scope
          </Typography>

          <Box
            sx={{
              rowGap: 3,
              columnGap: 2,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
            }}
          >
            <Field.Text name="email" label="Email address (optional)" />
            <Field.Text name="phone" label="Phone number (optional)" />
            <Field.Text name="nationalId" label="National ID (optional)" />

            <Field.Select name="gender" label="Gender (optional)">
              <MenuItem value="">
                <em>None</em>
              </MenuItem>
              {GENDER_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Field.Select>

            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <Field.MultiSelect
                checkbox
                chip
                name="branchIds"
                label="Branches"
                placeholder="All branches (leave empty for full access)"
                options={branchOptions}
              />
            </Box>
          </Box>

          <Box sx={{ mt: 3 }}>
            <Field.Switch name="isActive" label="Active account" />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create user'}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}

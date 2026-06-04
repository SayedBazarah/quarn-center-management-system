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

import { useTranslate } from 'src/locales';
import { createUser, updateUser, useUserFormOptions } from 'src/actions/user';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { usePermissions } from 'src/auth/hooks';

import { GENDER_OPTIONS } from './utils';

// ----------------------------------------------------------------------

type TFn = (key: string) => string;

function makeStrongPassword(t: TFn) {
  return zod
    .string()
    .min(8, { error: t('dialog.validation.passwordMin') })
    .refine((p) => /[a-z]/.test(p), { error: t('dialog.validation.passwordLower') })
    .refine((p) => /[A-Z]/.test(p), { error: t('dialog.validation.passwordUpper') })
    .refine((p) => /\d/.test(p), { error: t('dialog.validation.passwordDigit') });
}

function makeSchema(isEdit: boolean, t: TFn) {
  const strongPassword = makeStrongPassword(t);
  return zod.object({
    name: zod.string().min(3, { error: t('dialog.validation.nameMin') }),
    username: zod
      .string()
      .min(3, { error: t('dialog.validation.usernameMin') })
      .regex(/^[a-z0-9_.]+$/, { error: t('dialog.validation.usernameChars') }),
    // On edit, blank means "keep current"; otherwise it must be strong.
    password: isEdit ? zod.union([zod.literal(''), strongPassword]).optional() : strongPassword,
    email: zod.string().optional(),
    phone: zod.string().optional(),
    nationalId: zod.string().optional(),
    gender: zod.string().optional(),
    roleId: zod.string().min(1, { error: t('dialog.validation.roleRequired') }),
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
  const { t } = useTranslate(['users', 'common']);
  const { has } = usePermissions();
  // A non-approver's (Admin) create/update goes to the Owner for approval.
  const needsApproval = !has('ACCEPT.USER');
  const isEdit = !!currentUser;

  const { roles, branches } = useUserFormOptions(open);

  const defaultValues = useMemo(() => toFormValues(currentUser), [currentUser]);
  const schema = useMemo(() => makeSchema(isEdit, t), [isEdit, t]);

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
        toast.success(needsApproval ? t('dialog.toast.updateSubmitted') : t('dialog.toast.updated'));
      } else {
        await createUser(payload);
        toast.success(needsApproval ? t('dialog.toast.submitted') : t('dialog.toast.created'));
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

  const branchOptions: IUserOption[] = branches;

  return (
    <Dialog fullWidth maxWidth="md" open={open} onClose={handleClose}>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 2 }}>
          {isEdit ? t('dialog.titleEdit') : t('dialog.titleNew')}
        </DialogTitle>

        <DialogContent sx={{ typography: 'body2' }}>
          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            {t('dialog.sections.account')}
          </Typography>

          <Box
            sx={{
              rowGap: 3,
              columnGap: 2,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
            }}
          >
            <Field.Text name="name" label={t('common:fields.fullName')} />
            <Field.Text name="username" label={t('common:fields.username')} disabled={isEdit} />
            <Field.Text
              name="password"
              label={isEdit ? t('dialog.fields.newPassword') : t('common:fields.password')}
              type="password"
            />
            <Field.Select name="roleId" label={t('common:fields.role')}>
              {roles.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Field.Select>
          </Box>

          <Divider sx={{ my: 3, borderStyle: 'dashed' }} />

          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            {t('dialog.sections.contactScope')}
          </Typography>

          <Box
            sx={{
              rowGap: 3,
              columnGap: 2,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
            }}
          >
            <Field.Text name="email" label={`${t('common:fields.email')} ${t('common:misc.optional')}`} />
            <Field.Text name="phone" label={`${t('common:fields.phoneNumber')} ${t('common:misc.optional')}`} />
            <Field.Text name="nationalId" label={`${t('common:fields.nationalId')} ${t('common:misc.optional')}`} />

            <Field.Select name="gender" label={`${t('common:fields.gender')} ${t('common:misc.optional')}`}>
              <MenuItem value="">
                <em>{t('common:misc.none')}</em>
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
                label={t('common:fields.branches')}
                placeholder={t('dialog.fields.branchesAll')}
                options={branchOptions}
              />
            </Box>
          </Box>

          <Box sx={{ mt: 3 }}>
            <Field.Switch name="isActive" label={t('dialog.fields.activeAccount')} />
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

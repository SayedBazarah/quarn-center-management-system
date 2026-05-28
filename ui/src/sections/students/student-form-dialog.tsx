import type { IStudentItem } from 'src/types/student';

import dayjs from 'dayjs';
import * as zod from 'zod';
import { useForm } from 'react-hook-form';
import { useRef, useMemo, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useTranslate } from 'src/locales';
import { createStudent, updateStudent, useBranchShifts, useStudentFormOptions } from 'src/actions/student';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { GENDER_OPTIONS } from './utils';

// ----------------------------------------------------------------------

export const StudentFormSchema = zod.object({
  name: zod.string().min(3, { error: 'Name must be at least 3 characters' }),
  phone: zod.string().min(1, { error: 'Phone number is required' }),
  email: zod.string().optional(),
  nationalId: zod.string().optional(),
  gender: zod.string().optional(),
  birthDate: zod.any().nullable().optional(),
  address: zod.string().optional(),
  branchId: zod.string().min(1, { error: 'Branch is required' }),
  shiftId: zod.string().min(1, { error: 'Shift is required' }),
  parentName: zod.string().optional(),
  parentPhone: zod.string().optional(),
});

export type StudentFormSchemaType = zod.infer<typeof StudentFormSchema>;

const emptyValues: StudentFormSchemaType = {
  name: '',
  phone: '',
  email: '',
  nationalId: '',
  gender: '',
  birthDate: null,
  address: '',
  branchId: '',
  shiftId: '',
  parentName: '',
  parentPhone: '',
};

function toFormValues(student?: IStudentItem): StudentFormSchemaType {
  if (!student) return emptyValues;
  return {
    name: student.name ?? '',
    phone: student.phone ?? '',
    email: student.email ?? '',
    nationalId: student.nationalId ?? '',
    gender: student.gender ?? '',
    birthDate: student.birthDate ? dayjs(student.birthDate) : null,
    address: student.address ?? '',
    branchId: student.branchId?._id ?? '',
    shiftId: student.shiftId?._id ?? '',
    parentName: student.parentName ?? '',
    parentPhone: student.parentPhone ?? '',
  };
}

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** When provided, the dialog edits this student (PATCH); otherwise it creates one (POST). */
  currentStudent?: IStudentItem;
};

export function StudentFormDialog({ open, onClose, onSuccess, currentStudent }: Props) {
  const { t } = useTranslate(['students', 'common']);

  const isEdit = !!currentStudent;

  const { branches } = useStudentFormOptions(open);

  const defaultValues = useMemo(() => toFormValues(currentStudent), [currentStudent]);

  const schema = useMemo(
    () =>
      zod.object({
        name: zod.string().min(3, { message: t('dialog.validation.nameMin') }),
        phone: zod.string().min(1, { message: t('dialog.validation.phoneRequired') }),
        email: zod.string().optional(),
        nationalId: zod.string().optional(),
        gender: zod.string().optional(),
        birthDate: zod.any().nullable().optional(),
        address: zod.string().optional(),
        branchId: zod.string().min(1, { message: t('dialog.validation.branchRequired') }),
        shiftId: zod.string().min(1, { message: t('dialog.validation.shiftRequired') }),
        parentName: zod.string().optional(),
        parentPhone: zod.string().optional(),
      }),
    [t]
  );

  const methods = useForm<StudentFormSchemaType>({
    mode: 'onSubmit',
    resolver: zodResolver(schema),
    defaultValues,
  });

  const {
    reset,
    watch,
    setValue,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  const branchId = watch('branchId');
  const { shifts } = useBranchShifts(branchId);

  // Tracks the branch value to distinguish a real user change from the initial
  // prefill — so editing a student doesn't wipe its already-selected shift.
  const prevBranch = useRef(defaultValues.branchId);

  // Reset the form each time the dialog opens (or the target student changes).
  useEffect(() => {
    if (open) {
      reset(defaultValues);
      prevBranch.current = defaultValues.branchId;
    }
  }, [open, reset, defaultValues]);

  // Shift belongs to a branch — clear it only when the user actually changes branch.
  useEffect(() => {
    if (prevBranch.current && prevBranch.current !== branchId) {
      setValue('shiftId', '');
    }
    prevBranch.current = branchId;
  }, [branchId, setValue]);

  const handleClose = () => {
    reset(defaultValues);
    onClose();
  };

  const onSubmit = handleSubmit(async (data) => {
    const payload = {
      ...data,
      gender: (data.gender as 'MALE' | 'FEMALE' | '') || undefined,
      birthDate: data.birthDate ? dayjs(data.birthDate).toISOString() : undefined,
    };
    try {
      if (isEdit) {
        await updateStudent(currentStudent!.id, payload);
        toast.success(t('dialog.toast.updated'));
      } else {
        await createStudent(payload);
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
    <Dialog fullWidth maxWidth="md" open={open} onClose={handleClose}>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 2 }}>
          {isEdit ? t('dialog.titleEdit') : t('dialog.titleNew')}
        </DialogTitle>

        <DialogContent sx={{ typography: 'body2' }}>
          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            {t('dialog.sections.personal')}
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
            <Field.Text name="phone" label={t('common:fields.phoneNumber')} />
            <Field.Text
              name="email"
              label={`${t('common:fields.email')} ${t('common:misc.optional')}`}
            />
            <Field.Text
              name="nationalId"
              label={`${t('common:fields.nationalId')} ${t('common:misc.optional')}`}
            />

            <Field.Select
              name="gender"
              label={`${t('common:fields.gender')} ${t('common:misc.optional')}`}
            >
              <MenuItem value="">
                <em>{t('common:misc.none')}</em>
              </MenuItem>
              {GENDER_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Field.Select>

            <Field.DatePicker
              name="birthDate"
              label={`${t('common:fields.birthDate')} ${t('common:misc.optional')}`}
            />

            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <Field.Text
                name="address"
                label={`${t('common:fields.address')} ${t('common:misc.optional')}`}
              />
            </Box>
          </Box>

          <Divider sx={{ my: 3, borderStyle: 'dashed' }} />

          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            {t('dialog.sections.assignment')}
          </Typography>

          <Box
            sx={{
              rowGap: 3,
              columnGap: 2,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
            }}
          >
            <Field.Select name="branchId" label={t('common:fields.branch')}>
              {branches.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Field.Select>

            <Field.Select name="shiftId" label={t('common:fields.shift')} disabled={!branchId}>
              {shifts.length === 0 ? (
                <MenuItem value="" disabled>
                  {branchId ? t('dialog.hints.noShifts') : t('dialog.hints.selectBranch')}
                </MenuItem>
              ) : (
                shifts.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))
              )}
            </Field.Select>
          </Box>

          <Divider sx={{ my: 3, borderStyle: 'dashed' }} />

          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            {t('dialog.sections.guardian')}
          </Typography>

          <Box
            sx={{
              rowGap: 3,
              columnGap: 2,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
            }}
          >
            <Field.Text name="parentName" label={t('dialog.fields.parentName')} />
            <Field.Text name="parentPhone" label={t('dialog.fields.parentPhone')} />
          </Box>

          {!isEdit && branches.length === 0 && (
            <Alert severity="info" sx={{ mt: 3 }}>
              {t('dialog.hints.noBranches')}
            </Alert>
          )}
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

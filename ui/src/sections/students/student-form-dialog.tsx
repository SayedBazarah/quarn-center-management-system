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

import { createStudent, updateStudent, useBranchShifts, useStudentFormOptions } from 'src/actions/student';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { GENDER_OPTIONS } from './utils';

// ----------------------------------------------------------------------

export type StudentFormSchemaType = zod.infer<typeof StudentFormSchema>;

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
  const isEdit = !!currentStudent;

  const { branches } = useStudentFormOptions(open);

  const defaultValues = useMemo(() => toFormValues(currentStudent), [currentStudent]);

  const methods = useForm<StudentFormSchemaType>({
    mode: 'onSubmit',
    resolver: zodResolver(StudentFormSchema),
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
        toast.success('Student updated!');
      } else {
        await createStudent(payload);
        toast.success('Student created!');
      }
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${isEdit ? 'update' : 'create'} student`);
    }
  });

  return (
    <Dialog fullWidth maxWidth="md" open={open} onClose={handleClose}>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle sx={{ pb: 2 }}>{isEdit ? 'Edit student' : 'New student'}</DialogTitle>

        <DialogContent sx={{ typography: 'body2' }}>
          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            Personal details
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
            <Field.Text name="phone" label="Phone number" />
            <Field.Text name="email" label="Email address (optional)" />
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

            <Field.DatePicker name="birthDate" label="Birth date (optional)" />

            <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
              <Field.Text name="address" label="Address (optional)" />
            </Box>
          </Box>

          <Divider sx={{ my: 3, borderStyle: 'dashed' }} />

          <Typography variant="subtitle2" sx={{ mb: 2, color: 'text.secondary' }}>
            Assignment
          </Typography>

          <Box
            sx={{
              rowGap: 3,
              columnGap: 2,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
            }}
          >
            <Field.Select name="branchId" label="Branch">
              {branches.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Field.Select>

            <Field.Select name="shiftId" label="Shift" disabled={!branchId}>
              {shifts.length === 0 ? (
                <MenuItem value="" disabled>
                  {branchId ? 'No shifts in this branch' : 'Select a branch first'}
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
            Guardian (optional)
          </Typography>

          <Box
            sx={{
              rowGap: 3,
              columnGap: 2,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
            }}
          >
            <Field.Text name="parentName" label="Parent name" />
            <Field.Text name="parentPhone" label="Parent phone" />
          </Box>

          {!isEdit && branches.length === 0 && (
            <Alert severity="info" sx={{ mt: 3 }}>
              No branches found. Create a branch & shift first so students can be assigned.
            </Alert>
          )}
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create student'}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}

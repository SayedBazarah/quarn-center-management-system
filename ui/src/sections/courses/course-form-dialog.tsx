import type { ICourseItem } from 'src/types/course';

import * as zod from 'zod';
import { useForm } from 'react-hook-form';
import { useMemo, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';

import { useTranslate } from 'src/locales';
import { createCourse, updateCourse } from 'src/actions/course';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { CURRENCY, DURATION_UNIT_OPTIONS } from './utils';

// ----------------------------------------------------------------------

type TFn = (key: string) => string;

function makeCourseFormSchema(t: TFn) {
  return zod.object({
    name: zod.string().min(2, { error: t('dialog.validation.nameMin') }),
    // `Field.Text type="number"` stores a string; coerce on parse. Blank duration
    // becomes undefined (optional) rather than coercing to 0.
    duration: zod.preprocess(
      (v) => (v === '' || v === null || v === undefined ? undefined : v),
      zod.coerce.number().int().min(1, { error: t('dialog.validation.durationMin') }).optional()
    ),
    durationUnit: zod.string().min(1, { error: t('dialog.validation.durationUnitRequired') }),
    price: zod.coerce.number().min(0, { error: t('dialog.validation.priceMin') }),
    order: zod.coerce.number().int(),
    description: zod.string().optional(),
    isActive: zod.boolean(),
    isLevel: zod.boolean(),
  });
}

export type CourseFormSchemaType = zod.output<ReturnType<typeof makeCourseFormSchema>>;
type CourseFormInput = zod.input<ReturnType<typeof makeCourseFormSchema>>;

const emptyValues: CourseFormSchemaType = {
  name: '',
  duration: undefined,
  durationUnit: 'MONTH',
  price: 0,
  order: 0,
  description: '',
  isActive: true,
  isLevel: false,
};

function toFormValues(course?: ICourseItem): CourseFormSchemaType {
  if (!course) return emptyValues;
  return {
    name: course.name ?? '',
    duration: course.duration,
    durationUnit: course.durationUnit ?? 'MONTH',
    price: course.price ?? 0,
    order: course.order ?? 0,
    description: course.description ?? '',
    isActive: course.isActive,
    isLevel: course.isLevel ?? false,
  };
}

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentCourse?: ICourseItem;
};

export function CourseFormDialog({ open, onClose, onSuccess, currentCourse }: Props) {
  const { t } = useTranslate(['courses', 'common']);
  const isEdit = !!currentCourse;

  const defaultValues = useMemo(() => toFormValues(currentCourse), [currentCourse]);
  const schema = useMemo(() => makeCourseFormSchema(t), [t]);

  const methods = useForm<CourseFormInput, any, CourseFormSchemaType>({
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
    const payload = { ...data, durationUnit: data.durationUnit as 'DAY' | 'WEEK' | 'MONTH' };
    try {
      if (isEdit) {
        await updateCourse(currentCourse!.id, payload);
        toast.success(t('dialog.toast.updated'));
      } else {
        await createCourse(payload);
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

            <Box
              sx={{
                gap: 2,
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
              }}
            >
              <Field.Text name="duration" label={t('dialog.fields.duration')} type="number" />
              <Field.Select name="durationUnit" label={t('common:fields.durationUnit')}>
                {DURATION_UNIT_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Field.Select>
            </Box>

            <Box
              sx={{
                gap: 2,
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
              }}
            >
              <Field.Text
                name="price"
                label={t('common:fields.price')}
                type="number"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start">{CURRENCY}</InputAdornment>,
                  },
                }}
              />
              <Field.Text
                name="order"
                label={t('common:fields.order')}
                type="number"
                helperText="Lower numbers appear first"
              />
            </Box>

            <Field.Text
              name="description"
              label={t('dialog.fields.description')}
              multiline
              rows={3}
            />

            <Field.Switch name="isLevel" label={t('dialog.fields.isLevel')} />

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

import type { ILevelItem } from 'src/types/level';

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
import { useGetCourses } from 'src/actions/course';
import { createLevel, updateLevel } from 'src/actions/level';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

// ----------------------------------------------------------------------

type TFn = (key: string) => string;

function makeLevelFormSchema(t: TFn) {
  return zod.object({
    name: zod.string().min(2, { error: t('dialog.validation.nameMin') }),
    courseIds: zod.array(zod.string()),
    // `Field.Text type="number"` stores a string; coerce on parse.
    order: zod.coerce.number().int(),
    description: zod.string().optional(),
    isActive: zod.boolean(),
  });
}

export type LevelFormSchemaType = zod.output<ReturnType<typeof makeLevelFormSchema>>;
type LevelFormInput = zod.input<ReturnType<typeof makeLevelFormSchema>>;

const emptyValues: LevelFormSchemaType = {
  name: '',
  courseIds: [],
  order: 0,
  description: '',
  isActive: true,
};

function toFormValues(level?: ILevelItem): LevelFormSchemaType {
  if (!level) return emptyValues;
  return {
    name: level.name ?? '',
    courseIds: (level.courseIds ?? []).map((c) => c._id),
    order: level.order ?? 0,
    description: level.description ?? '',
    isActive: level.isActive,
  };
}

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentLevel?: ILevelItem;
};

export function LevelFormDialog({ open, onClose, onSuccess, currentLevel }: Props) {
  const { t } = useTranslate(['levels', 'common']);
  const isEdit = !!currentLevel;

  const { courses } = useGetCourses();
  const courseOptions = useMemo(
    () => courses.map((c) => ({ value: c._id, label: c.name })),
    [courses]
  );

  const defaultValues = useMemo(() => toFormValues(currentLevel), [currentLevel]);
  const schema = useMemo(() => makeLevelFormSchema(t), [t]);

  const methods = useForm<LevelFormInput, any, LevelFormSchemaType>({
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
    try {
      if (isEdit) {
        await updateLevel(currentLevel!.id, data);
        toast.success(t('dialog.toast.updated'));
      } else {
        await createLevel(data);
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

            <Field.MultiSelect
              checkbox
              chip
              name="courseIds"
              label={t('dialog.fields.courses')}
              placeholder={t('dialog.fields.coursesPlaceholder')}
              options={courseOptions}
            />

            <Field.Text
              name="order"
              label={t('dialog.fields.order')}
              type="number"
              helperText="Lower numbers appear first"
            />

            <Field.Text
              name="description"
              label={t('dialog.fields.description')}
              multiline
              rows={3}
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

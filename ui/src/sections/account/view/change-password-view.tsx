import * as zod from 'zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useBoolean } from 'minimal-shared/hooks';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { changePassword } from 'src/auth/context/jwt';

// ----------------------------------------------------------------------

type FormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export function ChangePasswordView() {
  const { t } = useTranslate(['account', 'common']);
  const router = useRouter();

  const showCurrent = useBoolean();
  const showNew = useBoolean();
  const showConfirm = useBoolean();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      zod
        .object({
          currentPassword: zod
            .string()
            .min(1, { message: t('changePassword.validation.currentRequired') }),
          newPassword: zod
            .string()
            .min(8, { message: t('changePassword.validation.newMin') })
            .regex(/[a-z]/, { message: t('changePassword.validation.newLower') })
            .regex(/[A-Z]/, { message: t('changePassword.validation.newUpper') })
            .regex(/\d/, { message: t('changePassword.validation.newDigit') }),
          confirmPassword: zod.string(),
        })
        .refine((values) => values.newPassword === values.confirmPassword, {
          path: ['confirmPassword'],
          message: t('changePassword.validation.confirmMatch'),
        }),
    [t]
  );

  const methods = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = methods;

  const onSubmit = handleSubmit(async (data) => {
    setErrorMessage(null);
    try {
      await changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      toast.success(t('changePassword.toast.success'));
      reset();
      router.push(paths.dashboard.account);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('changePassword.toast.failed');
      setErrorMessage(msg);
      toast.error(msg);
    }
  });

  return (
    <DashboardContent maxWidth="sm">
      <CustomBreadcrumbs
        heading={t('changePassword.title')}
        backHref={paths.dashboard.account}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('title'), href: paths.dashboard.account },
          { name: t('changePassword.title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Card sx={{ p: { xs: 3, md: 4 } }}>
        <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
          {t('changePassword.subtitle')}
        </Typography>

        <Form methods={methods} onSubmit={onSubmit}>
          <Stack spacing={3}>
            <Field.Text
              name="currentPassword"
              label={t('changePassword.currentPassword')}
              type={showCurrent.value ? 'text' : 'password'}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={showCurrent.onToggle} edge="end">
                        <Iconify
                          icon={showCurrent.value ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
                        />
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Field.Text
              name="newPassword"
              label={t('changePassword.newPassword')}
              type={showNew.value ? 'text' : 'password'}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={showNew.onToggle} edge="end">
                        <Iconify icon={showNew.value ? 'solar:eye-bold' : 'solar:eye-closed-bold'} />
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Field.Text
              name="confirmPassword"
              label={t('changePassword.confirmPassword')}
              type={showConfirm.value ? 'text' : 'password'}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={showConfirm.onToggle} edge="end">
                        <Iconify
                          icon={showConfirm.value ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
                        />
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            {errorMessage && (
              <Typography variant="body2" sx={{ color: 'error.main' }}>
                {errorMessage}
              </Typography>
            )}

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
              <Button color="inherit" variant="outlined" onClick={() => router.back()}>
                {t('common:actions.cancel')}
              </Button>
              <Button type="submit" variant="contained" loading={isSubmitting}>
                {t('changePassword.submit')}
              </Button>
            </Box>
          </Stack>
        </Form>
      </Card>
    </DashboardContent>
  );
}

import type { IStudentItem } from 'src/types/student';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';

import { fDate } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';

import { Iconify } from 'src/components/iconify';

import { GENDER_OPTIONS } from './utils';

// ----------------------------------------------------------------------

type Props = { student: IStudentItem };

function DetailRow({ icon, label, value }: { icon: string; label: string; value?: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', typography: 'body2' }}>
      <Iconify icon={icon as any} width={20} sx={{ color: 'text.disabled', flexShrink: 0, mt: 0.25 }} />
      <Box sx={{ color: 'text.secondary', width: 120, flexShrink: 0 }}>{label}</Box>
      <Box sx={{ flex: '1 1 auto', fontWeight: 'fontWeightMedium' }}>{value || '—'}</Box>
    </Box>
  );
}

export function StudentDetailsInfo({ student }: Props) {
  const { t } = useTranslate(['students', 'common']);

  const genderLabel = GENDER_OPTIONS.find((g) => g.value === student.gender)?.label;

  const fee = student.shiftId
    ? `Reg. ${student.shiftId.registrationFee} · Monthly ${student.shiftId.subscriptionFee}`
    : '—';

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title={t('details.info.headers.personal')} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:phone-bold" label={t('common:fields.phone')} value={student.phone} />
            <DetailRow icon="solar:letter-bold" label={t('common:fields.email')} value={student.email} />
            <DetailRow icon="solar:user-id-bold" label={t('common:fields.nationalId')} value={student.nationalId} />
            <DetailRow icon="solar:user-rounded-bold" label={t('common:fields.gender')} value={genderLabel} />
            <DetailRow
              icon="solar:calendar-date-bold"
              label={t('common:fields.birthDate')}
              value={student.birthDate ? fDate(student.birthDate) : undefined}
            />
            <DetailRow icon="solar:flag-bold" label={t('common:fields.address')} value={student.address} />
          </Stack>
        </Card>

        <Card sx={{ mt: 3 }}>
          <CardHeader title={t('details.info.headers.guardian')} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:users-group-rounded-bold" label={t('details.info.labels.parent')} value={student.parentName} />
            <DetailRow icon="solar:phone-bold" label={t('details.info.labels.parentPhone')} value={student.parentPhone} />
          </Stack>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title={t('details.info.headers.assignment')} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:home-angle-bold-duotone" label={t('common:fields.branch')} value={student.branchId?.name} />
            <DetailRow icon="solar:clock-circle-bold" label={t('common:fields.shift')} value={student.shiftId?.name} />
          </Stack>
          <Divider sx={{ borderStyle: 'dashed' }} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:wad-of-money-bold" label={t('common:misc.fees')} value={fee} />
            <DetailRow
              icon="solar:bill-list-bold"
              label={t('common:misc.registration')}
              value={
                <Typography
                  variant="body2"
                  sx={{ color: student.registrationFeePaid ? 'success.main' : 'warning.main' }}
                >
                  {student.registrationFeePaid ? t('common:status.paid') : t('common:status.unpaid')}
                </Typography>
              }
            />
          </Stack>
        </Card>
      </Grid>
    </Grid>
  );
}

import type { IStudentItem } from 'src/types/student';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';

import { fDate } from 'src/utils/format-time';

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
  const genderLabel = GENDER_OPTIONS.find((g) => g.value === student.gender)?.label;

  const fee = student.shiftId
    ? `Reg. ${student.shiftId.registrationFee} · Monthly ${student.shiftId.subscriptionFee}`
    : '—';

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title="Personal details" />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:phone-bold" label="Phone" value={student.phone} />
            <DetailRow icon="solar:letter-bold" label="Email" value={student.email} />
            <DetailRow icon="solar:user-id-bold" label="National ID" value={student.nationalId} />
            <DetailRow icon="solar:user-rounded-bold" label="Gender" value={genderLabel} />
            <DetailRow
              icon="solar:calendar-date-bold"
              label="Birth date"
              value={student.birthDate ? fDate(student.birthDate) : undefined}
            />
            <DetailRow icon="solar:flag-bold" label="Address" value={student.address} />
          </Stack>
        </Card>

        <Card sx={{ mt: 3 }}>
          <CardHeader title="Guardian" />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:users-group-rounded-bold" label="Parent" value={student.parentName} />
            <DetailRow icon="solar:phone-bold" label="Parent phone" value={student.parentPhone} />
          </Stack>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title="Assignment" />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:home-angle-bold-duotone" label="Branch" value={student.branchId?.name} />
            <DetailRow icon="solar:clock-circle-bold" label="Shift" value={student.shiftId?.name} />
          </Stack>
          <Divider sx={{ borderStyle: 'dashed' }} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:wad-of-money-bold" label="Fees" value={fee} />
            <DetailRow
              icon="solar:bill-list-bold"
              label="Registration"
              value={
                <Typography
                  variant="body2"
                  sx={{ color: student.registrationFeePaid ? 'success.main' : 'warning.main' }}
                >
                  {student.registrationFeePaid ? 'Paid' : 'Not paid'}
                </Typography>
              }
            />
          </Stack>
        </Card>
      </Grid>
    </Grid>
  );
}

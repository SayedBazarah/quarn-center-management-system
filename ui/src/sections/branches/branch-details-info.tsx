import type { IBranchItem } from 'src/types/branch';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';

import { fDate } from 'src/utils/format-time';

import { useGetStudentsByBranch } from 'src/actions/branch';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type Props = { branch: IBranchItem };

function DetailRow({ icon, label, value }: { icon: string; label: string; value?: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', typography: 'body2' }}>
      <Iconify icon={icon as any} width={20} sx={{ color: 'text.disabled', flexShrink: 0, mt: 0.25 }} />
      <Box sx={{ color: 'text.secondary', width: 100, flexShrink: 0 }}>{label}</Box>
      <Box sx={{ flex: '1 1 auto', fontWeight: 'fontWeightMedium' }}>{value || '—'}</Box>
    </Box>
  );
}

function StatCard({ icon, label, value }: { icon: string; label: string; value: number | string }) {
  return (
    <Card sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box
        sx={{
          width: 48,
          height: 48,
          display: 'flex',
          borderRadius: '50%',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'primary.main',
          bgcolor: 'primary.lighter',
        }}
      >
        <Iconify icon={icon as any} width={24} />
      </Box>
      <Box>
        <Typography variant="h4">{value}</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {label}
        </Typography>
      </Box>
    </Card>
  );
}

export function BranchDetailsInfo({ branch }: Props) {
  const { students } = useGetStudentsByBranch(branch.id);

  const shiftCount = branch.shifts?.length ?? 0;
  const activeShifts = (branch.shifts ?? []).filter((s) => s.isActive).length;

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title="Branch details" />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:home-angle-bold-duotone" label="Name" value={branch.name} />
            <DetailRow icon="solar:flag-bold" label="Address" value={branch.address} />
            <DetailRow icon="solar:phone-bold" label="Phone" value={branch.phone} />
            <DetailRow
              icon="solar:check-circle-bold"
              label="Status"
              value={
                <Label variant="soft" color={branch.isActive ? 'success' : 'default'}>
                  {branch.isActive ? 'Active' : 'Inactive'}
                </Label>
              }
            />
          </Stack>
          <Divider sx={{ borderStyle: 'dashed' }} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:calendar-date-bold" label="Created" value={fDate(branch.createdAt)} />
          </Stack>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Stack spacing={3}>
          <StatCard icon="solar:clock-circle-bold" label="Total shifts" value={shiftCount} />
          <StatCard icon="solar:check-circle-bold" label="Active shifts" value={activeShifts} />
          <StatCard icon="solar:users-group-rounded-bold" label="Students" value={students.length} />
        </Stack>
      </Grid>
    </Grid>
  );
}

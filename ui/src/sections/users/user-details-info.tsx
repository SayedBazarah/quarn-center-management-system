import type { IUserItem } from 'src/types/user';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import CardHeader from '@mui/material/CardHeader';

import { fDateTime } from 'src/utils/format-time';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { getRoleColor, GENDER_OPTIONS } from './utils';

// ----------------------------------------------------------------------

type Props = { user: IUserItem };

function DetailRow({ icon, label, value }: { icon: string; label: string; value?: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', typography: 'body2' }}>
      <Iconify icon={icon as any} width={20} sx={{ color: 'text.disabled', flexShrink: 0, mt: 0.25 }} />
      <Box sx={{ color: 'text.secondary', width: 120, flexShrink: 0 }}>{label}</Box>
      <Box sx={{ flex: '1 1 auto', fontWeight: 'fontWeightMedium' }}>{value || '—'}</Box>
    </Box>
  );
}

export function UserDetailsInfo({ user }: Props) {
  const genderLabel = GENDER_OPTIONS.find((g) => g.value === user.gender)?.label;

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title="Account" />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:user-rounded-bold" label="Full name" value={user.name} />
            <DetailRow icon="solar:user-id-bold" label="Username" value={`@${user.username}`} />
            <DetailRow
              icon="solar:shield-keyhole-bold-duotone"
              label="Role"
              value={
                <Label variant="soft" color={getRoleColor(user.roleId?.name)}>
                  {user.roleId?.name ?? '—'}
                </Label>
              }
            />
            <DetailRow
              icon="solar:check-circle-bold"
              label="Status"
              value={
                <Label variant="soft" color={user.isActive ? 'success' : 'default'}>
                  {user.isActive ? 'Active' : 'Inactive'}
                </Label>
              }
            />
          </Stack>
          <Divider sx={{ borderStyle: 'dashed' }} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow
              icon="solar:clock-circle-bold"
              label="Last login"
              value={user.lastLoginAt ? fDateTime(user.lastLoginAt) : 'Never'}
            />
            <DetailRow
              icon="solar:calendar-date-bold"
              label="Created"
              value={fDateTime(user.createdAt)}
            />
          </Stack>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title="Contact" />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:letter-bold" label="Email" value={user.email} />
            <DetailRow icon="solar:phone-bold" label="Phone" value={user.phone} />
            <DetailRow icon="solar:user-id-bold" label="National ID" value={user.nationalId} />
            <DetailRow icon="solar:user-rounded-bold" label="Gender" value={genderLabel} />
          </Stack>
        </Card>

        <Card sx={{ mt: 3 }}>
          <CardHeader
            title="Branch access"
            subheader={user.branchIds.length === 0 ? 'Full access (all branches)' : undefined}
          />
          <Box sx={{ p: 3 }}>
            {user.branchIds.length === 0 ? (
              <Label variant="soft" color="info" startIcon={<Iconify icon="solar:home-angle-bold-duotone" />}>
                All branches
              </Label>
            ) : (
              <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
                {user.branchIds.map((branch) => (
                  <Chip
                    key={branch._id}
                    size="small"
                    variant="soft"
                    label={branch.name}
                    icon={<Iconify icon="solar:home-angle-bold-duotone" />}
                  />
                ))}
              </Box>
            )}
          </Box>
        </Card>
      </Grid>
    </Grid>
  );
}

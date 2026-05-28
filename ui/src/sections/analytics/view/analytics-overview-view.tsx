import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';

import { useAuthContext } from 'src/auth/hooks';

// ----------------------------------------------------------------------

const STATS = [
  { label: 'Students', value: '—', icon: 'solar:users-group-rounded-bold' },
  { label: 'Branches', value: '—', icon: 'solar:home-angle-bold-duotone' },
  { label: 'Courses', value: '—', icon: 'solar:notebook-bold-duotone' },
  { label: 'Staff users', value: '—', icon: 'solar:shield-keyhole-bold-duotone' },
] as const;

// ----------------------------------------------------------------------

export function AnalyticsOverviewView() {
  const { user } = useAuthContext();

  return (
    <DashboardContent maxWidth="xl">
      <Typography variant="h4" sx={{ mb: 1 }}>
        Welcome back{user?.displayName ? `, ${user.displayName}` : ''} 👋
      </Typography>

      <Typography variant="body2" sx={{ mb: 5, color: 'text.secondary' }}>
        Overview of your Quran center.
      </Typography>

      <Box
        sx={{
          gap: 3,
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(1, 1fr)',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(4, 1fr)',
          },
        }}
      >
        {STATS.map((stat) => (
          <Card
            key={stat.label}
            sx={{
              p: 3,
              gap: 2,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Iconify icon={stat.icon} width={48} sx={{ color: 'primary.main' }} />

            <Box>
              <Typography variant="h3">{stat.value}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {stat.label}
              </Typography>
            </Box>
          </Card>
        ))}
      </Box>
    </DashboardContent>
  );
}

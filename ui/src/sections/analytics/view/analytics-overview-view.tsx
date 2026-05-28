import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';

import { DashboardContent } from 'src/layouts/dashboard';

import { useTranslate } from 'src/locales';

import { Iconify } from 'src/components/iconify';

import { useAuthContext } from 'src/auth/hooks';

// ----------------------------------------------------------------------

export function AnalyticsOverviewView() {
  const { user } = useAuthContext();
  const { t } = useTranslate(['analytics']);

  const stats = [
    { label: t('tiles.students'), value: '—', icon: 'solar:users-group-rounded-bold' },
    { label: t('tiles.branches'), value: '—', icon: 'solar:home-angle-bold-duotone' },
    { label: t('tiles.courses'), value: '—', icon: 'solar:notebook-bold-duotone' },
    { label: t('tiles.staffUsers'), value: '—', icon: 'solar:shield-keyhole-bold-duotone' },
  ] as const;

  return (
    <DashboardContent maxWidth="xl">
      <Typography variant="h4" sx={{ mb: 1 }}>
        {user?.displayName
          ? t('welcome', { name: user.displayName })
          : t('welcomeNoName')}
      </Typography>

      <Typography variant="body2" sx={{ mb: 5, color: 'text.secondary' }}>
        {t('subtitle')}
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
        {stats.map((stat) => (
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

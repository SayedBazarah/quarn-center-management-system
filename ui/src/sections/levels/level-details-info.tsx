import type { ILevelItem } from 'src/types/level';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';

import { fDate } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { fNames } from './utils';

// ----------------------------------------------------------------------

type Props = { level: ILevelItem };

function DetailRow({ icon, label, value }: { icon: string; label: string; value?: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', typography: 'body2' }}>
      <Iconify icon={icon as any} width={20} sx={{ color: 'text.disabled', flexShrink: 0, mt: 0.25 }} />
      <Box sx={{ color: 'text.secondary', width: 110, flexShrink: 0 }}>{label}</Box>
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

export function LevelDetailsInfo({ level }: Props) {
  const { t } = useTranslate(['levels', 'common']);

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title={t('details.detailsTitle')} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:users-group-rounded-bold" label={t('details.fields.name')} value={level.name} />
            <DetailRow
              icon="solar:notebook-bold-duotone"
              label={t('details.fields.courses')}
              value={fNames(level.courseIds)}
            />
            <DetailRow icon="solar:list-bold" label={t('details.fields.order')} value={level.order} />
            <DetailRow
              icon="solar:check-circle-bold"
              label={t('details.fields.status')}
              value={
                <Label variant="soft" color={level.isActive ? 'success' : 'default'}>
                  {level.isActive ? t('status.active') : t('status.inactive')}
                </Label>
              }
            />
          </Stack>

          {level.description && (
            <>
              <Divider sx={{ borderStyle: 'dashed' }} />
              <Box sx={{ p: 3 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  {t('details.descriptionTitle')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {level.description}
                </Typography>
              </Box>
            </>
          )}

          <Divider sx={{ borderStyle: 'dashed' }} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:calendar-date-bold" label={t('details.fields.created')} value={fDate(level.createdAt)} />
          </Stack>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Stack spacing={3}>
          <StatCard
            icon="solar:users-group-rounded-bold"
            label={t('details.fields.members')}
            value={level.memberCount}
          />
        </Stack>
      </Grid>
    </Grid>
  );
}

import type { ICourseItem } from 'src/types/course';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';

import { fDate } from 'src/utils/format-time';

import { useGetStudentsByCourse } from 'src/actions/course';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { fPrice, fDuration } from './utils';

// ----------------------------------------------------------------------

type Props = { course: ICourseItem };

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

export function CourseDetailsInfo({ course }: Props) {
  const { students } = useGetStudentsByCourse(course.id);

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardHeader title="Course details" />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:notebook-bold-duotone" label="Name" value={course.name} />
            <DetailRow
              icon="solar:clock-circle-bold"
              label="Duration"
              value={fDuration(course.duration, course.durationUnit)}
            />
            <DetailRow icon="solar:wad-of-money-bold" label="Price" value={fPrice(course.price)} />
            <DetailRow icon="solar:list-bold" label="Display order" value={course.order} />
            <DetailRow
              icon="solar:check-circle-bold"
              label="Status"
              value={
                <Label variant="soft" color={course.isActive ? 'success' : 'default'}>
                  {course.isActive ? 'Active' : 'Inactive'}
                </Label>
              }
            />
          </Stack>

          {course.description && (
            <>
              <Divider sx={{ borderStyle: 'dashed' }} />
              <Box sx={{ p: 3 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Description
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {course.description}
                </Typography>
              </Box>
            </>
          )}

          <Divider sx={{ borderStyle: 'dashed' }} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <DetailRow icon="solar:calendar-date-bold" label="Created" value={fDate(course.createdAt)} />
          </Stack>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Stack spacing={3}>
          <StatCard icon="solar:users-group-rounded-bold" label="Enrolled students" value={students.length} />
          <StatCard icon="solar:wad-of-money-bold" label="Price" value={fPrice(course.price)} />
        </Stack>
      </Grid>
    </Grid>
  );
}

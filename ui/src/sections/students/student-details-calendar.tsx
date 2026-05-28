import type { IStudentItem } from 'src/types/student';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

// ----------------------------------------------------------------------

type Props = { student: IStudentItem };

const WEEK_DAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
// A typical recurring class week (Fri = day off).
const CLASS_DAYS = new Set(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu']);

export function StudentDetailsCalendar({ student }: Props) {
  const shift = student.shiftId;

  return (
    <Stack spacing={3}>
      <Card sx={{ p: 3 }}>
        <Box sx={{ gap: 1.5, display: 'flex', alignItems: 'center', mb: 2 }}>
          <Iconify icon="solar:calendar-date-bold" sx={{ color: 'primary.main' }} />
          <Typography variant="subtitle1">Weekly schedule</Typography>
        </Box>

        {shift ? (
          <>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              Recurring class time based on the assigned <strong>{shift.name}</strong> shift.
            </Typography>

            <Box
              sx={{
                gap: 1,
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(7, 1fr)' },
              }}
            >
              {WEEK_DAYS.map((day) => {
                const isClassDay = CLASS_DAYS.has(day);
                return (
                  <Box
                    key={day}
                    sx={[
                      {
                        p: 1.5,
                        borderRadius: 1.5,
                        textAlign: 'center',
                        border: (theme) => `solid 1px ${theme.vars.palette.divider}`,
                      },
                      isClassDay
                        ? { bgcolor: 'primary.lighter', borderColor: 'primary.light' }
                        : { opacity: 0.6 },
                    ]}
                  >
                    <Typography variant="subtitle2">{day}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      {isClassDay ? `${shift.startTime ?? '—'}–${shift.endTime ?? '—'}` : 'Off'}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            No shift assigned, so there is no recurring schedule yet.
          </Typography>
        )}
      </Card>

      <Card>
        <EmptyContent
          title="Session calendar coming soon"
          description="Per-session attendance and a full month calendar will appear here once the Sessions module is wired to the API."
          sx={{ py: 8 }}
        />
      </Card>
    </Stack>
  );
}

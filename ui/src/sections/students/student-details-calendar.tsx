import type { IStudentItem } from 'src/types/student';

import { Trans } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { useTranslate } from 'src/locales';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

// ----------------------------------------------------------------------

type Props = { student: IStudentItem };

const WEEK_DAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
// A typical recurring class week (Fri = day off).
const CLASS_DAYS = new Set(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu']);

export function StudentDetailsCalendar({ student }: Props) {
  const { t } = useTranslate(['students', 'common']);
  const shift = student.shiftId;

  return (
    <Stack spacing={3}>
      <Card sx={{ p: 3 }}>
        <Box sx={{ gap: 1.5, display: 'flex', alignItems: 'center', mb: 2 }}>
          <Iconify icon="solar:calendar-date-bold" sx={{ color: 'primary.main' }} />
          <Typography variant="subtitle1">{t('details.calendar.weekly')}</Typography>
        </Box>

        {shift ? (
          <>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              <Trans
                i18nKey="details.calendar.weeklyHelper"
                ns="students"
                values={{ shift: shift.name }}
                components={{ strong: <strong /> }}
              />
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
                      {isClassDay ? `${shift.startTime ?? '—'}–${shift.endTime ?? '—'}` : t('common:misc.off')}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('details.calendar.noShift')}
          </Typography>
        )}
      </Card>

      <Card>
        <EmptyContent
          title={t('details.calendar.comingTitle')}
          description={t('details.calendar.comingSubtitle')}
          sx={{ py: 8 }}
        />
      </Card>
    </Stack>
  );
}

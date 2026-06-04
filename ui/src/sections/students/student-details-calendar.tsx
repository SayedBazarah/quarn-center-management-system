import type { IStudentItem } from 'src/types/student';

import dayjs from 'dayjs';
import { Trans } from 'react-i18next';
import { useMemo, useState, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';

import { useTranslate } from 'src/locales';
import {
  markAbsent,
  unmarkAbsent,
  useGetStudentAttendance,
  useGetAttendanceSummary,
} from 'src/actions/attendance';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { usePermissions } from 'src/auth/hooks';

// ----------------------------------------------------------------------

type Props = { student: IStudentItem };

// Sat..Fri matches the weekly schedule above; Friday is the only off day.
const WEEKDAY_KEYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

// Map dayjs's getDay() (0=Sun..6=Sat) onto our Sat-first column index (0..6).
const colFor = (jsDay: number) => (jsDay + 1) % 7;

const ymd = (d: dayjs.Dayjs) => d.format('YYYY-MM-DD');

export function StudentDetailsCalendar({ student }: Props) {
  const { t } = useTranslate(['students', 'common']);
  const { has } = usePermissions();
  const canMark = has('MARK.ATTENDANCE');
  const billable = student.status === 'ACTIVE' || student.status === 'LATE';
  const shift = student.shiftId;

  const [cursor, setCursor] = useState(() => dayjs().tz().startOf('month'));
  const [busyDate, setBusyDate] = useState<string | null>(null);

  const period = cursor.format('YYYY-MM');
  const { records, refetch } = useGetStudentAttendance(student.id, period);
  const { summary: monthSummary, refetch: refetchMonthSummary } = useGetAttendanceSummary(
    student.id,
    cursor.year(),
    cursor.month() + 1,
  );
  const { summary: yearSummary, refetch: refetchYearSummary } = useGetAttendanceSummary(
    student.id,
    cursor.year(),
  );

  const absentSet = useMemo(() => new Set(records.map((r) => r.date)), [records]);

  // Build the 6×7 grid: leading days from the previous month so the 1st lands
  // in the right Sat-first column, then all days of the current month, then
  // trailing days from the next month to round out the last row.
  const cells = useMemo(() => {
    const start = cursor.startOf('month');
    const end = cursor.endOf('month');
    const leading = colFor(start.day());
    const out: { date: dayjs.Dayjs; inMonth: boolean }[] = [];
    for (let i = leading; i > 0; i -= 1) out.push({ date: start.subtract(i, 'day'), inMonth: false });
    for (let d = 1; d <= end.date(); d += 1) out.push({ date: start.date(d), inMonth: true });
    while (out.length % 7 !== 0) {
      out.push({ date: end.add(out.length - leading - end.date() + 1, 'day'), inMonth: false });
    }
    // Make sure we always render whole weeks (1 row min, no max — let it grow).
    return out;
  }, [cursor]);

  const today = dayjs().tz();
  const isFuture = (d: dayjs.Dayjs) => d.isAfter(today, 'day');
  const isPast = (d: dayjs.Dayjs) => d.isBefore(today, 'day');
  const isFriday = (d: dayjs.Dayjs) => d.day() === 5;

  const refresh = useCallback(() => {
    refetch();
    refetchMonthSummary();
    refetchYearSummary();
  }, [refetch, refetchMonthSummary, refetchYearSummary]);

  const toggleAbsent = useCallback(
    async (d: dayjs.Dayjs) => {
      const date = ymd(d);
      setBusyDate(date);
      try {
        if (absentSet.has(date)) {
          await unmarkAbsent(student.id, date);
          toast.success(t('details.calendar.attendance.toast.unmarked'));
        } else {
          await markAbsent(student.id, date);
          toast.success(t('details.calendar.attendance.toast.marked'));
        }
        refresh();
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : t(
                absentSet.has(date)
                  ? 'details.calendar.attendance.toast.unmarkFailed'
                  : 'details.calendar.attendance.toast.markFailed',
              ),
        );
      } finally {
        setBusyDate(null);
      }
    },
    [absentSet, refresh, student.id, t],
  );

  const isInteractive = canMark && billable && !!shift;
  const disabledReason = !billable
    ? t('details.calendar.attendance.notActive')
    : !shift
      ? t('details.calendar.attendance.noShiftYet')
      : '';

  const renderHeader = () => (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ mb: 2, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
    >
      <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
        <Iconify icon="solar:calendar-date-bold" sx={{ color: 'primary.main' }} />
        <Typography variant="subtitle1">{t('details.calendar.attendance.title')}</Typography>
      </Box>

      <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
        <Tooltip arrow title={t('details.calendar.attendance.prevMonth')}>
          <IconButton onClick={() => setCursor((c) => c.subtract(1, 'month'))}>
            <Iconify icon="eva:arrow-ios-back-fill" />
          </IconButton>
        </Tooltip>
        <Typography
          variant="subtitle2"
          sx={{ minWidth: 140, textAlign: 'center', textTransform: 'capitalize' }}
        >
          {cursor.format('MMMM YYYY')}
        </Typography>
        <Tooltip arrow title={t('details.calendar.attendance.nextMonth')}>
          <IconButton onClick={() => setCursor((c) => c.add(1, 'month'))}>
            <Iconify icon="eva:arrow-ios-forward-fill" />
          </IconButton>
        </Tooltip>
        <Button size="small" onClick={() => setCursor(dayjs().tz().startOf('month'))}>
          {t('details.calendar.attendance.today')}
        </Button>
      </Box>
    </Stack>
  );

  const renderSummary = () => (
    <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
      <Label color="error" variant="soft">
        {t('details.calendar.attendance.absentMonth')}: {monthSummary?.absent ?? 0}
        {monthSummary ? ` / ${monthSummary.scheduledDays}` : ''}
      </Label>
      <Label color="warning" variant="soft">
        {t('details.calendar.attendance.absentYear')}: {yearSummary?.absent ?? 0}
      </Label>
    </Stack>
  );

  const renderCell = (cell: { date: dayjs.Dayjs; inMonth: boolean }) => {
    const date = ymd(cell.date);
    const friday = isFriday(cell.date);
    const future = isFuture(cell.date);
    const past = isPast(cell.date);
    const isAbsent = absentSet.has(date);
    const isToday = cell.date.isSame(today, 'day');

    // Only today is editable. Past days show their attendance status (green /
    // red) but the click is disabled. Future days are faded as before.
    const interactive = isInteractive && cell.inMonth && !friday && isToday;
    const isBusy = busyDate === date;

    const tooltip = !cell.inMonth
      ? ''
      : friday
        ? t('details.calendar.attendance.friday')
        : future
          ? t('details.calendar.attendance.future')
          : past
            ? t('details.calendar.attendance.past')
            : !canMark
              ? ''
              : disabledReason
                ? disabledReason
                : isAbsent
                  ? t('details.calendar.attendance.unmarkAbsent')
                  : t('details.calendar.attendance.markAbsent');

    let bg = 'background.paper';
    let fg: string = 'text.disabled';
    let borderColor = 'divider';
    if (cell.inMonth && !friday && !future) {
      if (isAbsent) {
        bg = 'error.lighter';
        fg = 'error.darker';
        borderColor = 'error.light';
      } else {
        bg = 'success.lighter';
        fg = 'success.darker';
        borderColor = 'success.light';
      }
    } else if (friday) {
      bg = 'background.neutral';
    }

    const cellContent = (
      <Box
        component={interactive ? 'button' : 'div'}
        onClick={interactive ? () => toggleAbsent(cell.date) : undefined}
        disabled={interactive ? isBusy : undefined}
        sx={[
          (theme) => ({
            position: 'relative',
            p: 1,
            minHeight: 64,
            borderRadius: 1.5,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.5,
            border: 'solid 1px',
            borderColor,
            bgcolor: bg,
            color: fg,
            fontFamily: 'inherit',
            cursor: interactive ? 'pointer' : 'default',
            opacity: cell.inMonth ? 1 : 0.45,
            transition: theme.transitions.create(['background-color', 'transform'], {
              duration: theme.transitions.duration.shortest,
            }),
            '&:hover': interactive
              ? { transform: 'scale(1.02)', bgcolor: isAbsent ? 'error.light' : 'success.light' }
              : undefined,
          }),
          isToday && {
            outline: (theme) => `2px solid ${theme.vars.palette.primary.main}`,
            outlineOffset: '-2px',
          },
        ]}
      >
        <Typography variant="subtitle2">{cell.date.date()}</Typography>
        {isAbsent && cell.inMonth && (
          <Iconify icon="solar:close-circle-bold" width={14} sx={{ color: 'error.dark' }} />
        )}
        {!isAbsent && !friday && !future && cell.inMonth && (
          <Iconify icon="solar:check-circle-bold" width={14} sx={{ color: 'success.dark' }} />
        )}
        {isBusy && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'rgba(255,255,255,0.6)',
              borderRadius: 1.5,
            }}
          >
            <CircularProgress size={18} />
          </Box>
        )}
      </Box>
    );

    return (
      <Tooltip arrow title={tooltip} key={date}>
        <Box>{cellContent}</Box>
      </Tooltip>
    );
  };

  return (
    <Stack spacing={3}>
      {/* Weekly schedule (context: which days of the week are class days). */}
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
              {WEEKDAY_KEYS.map((day) => {
                const isClassDay = day !== 'Fri';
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
                    <Typography variant="subtitle2">{t(`details.calendar.days.${day}`)}</Typography>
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

      {/* Monthly attendance grid. */}
      <Card sx={{ p: 3 }}>
        {renderHeader()}
        {renderSummary()}

        {!shift || !billable ? (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {disabledReason}
          </Typography>
        ) : (
          <Box>
            <Box
              sx={{
                gap: 1,
                mb: 1,
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
              }}
            >
              {WEEKDAY_KEYS.map((d) => (
                <Typography
                  key={d}
                  variant="caption"
                  sx={{ textAlign: 'center', color: 'text.secondary' }}
                >
                  {t(`details.calendar.days.${d}`)}
                </Typography>
              ))}
            </Box>

            <Box
              sx={{
                gap: 1,
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
              }}
            >
              {cells.map(renderCell)}
            </Box>
          </Box>
        )}
      </Card>
    </Stack>
  );
}

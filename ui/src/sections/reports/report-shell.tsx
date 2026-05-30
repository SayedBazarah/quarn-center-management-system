import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { useTranslate } from 'src/locales';

// ----------------------------------------------------------------------

/** Shared YYYY-MM-DD <-> Dayjs state for the three report pages. Defaults to
 *  the last 30 days, matching the backend's default range. */
export function useReportRange(initialDays = 30) {
  const [from, setFrom] = useState<Dayjs>(() => dayjs().subtract(initialDays, 'day'));
  const [to, setTo] = useState<Dayjs>(() => dayjs());
  return {
    from: from.format('YYYY-MM-DD'),
    to: to.format('YYYY-MM-DD'),
    fromValue: from,
    toValue: to,
    setFrom,
    setTo,
  };
}

// ----------------------------------------------------------------------

export function ReportRangePicker({
  fromValue,
  toValue,
  setFrom,
  setTo,
  extra,
}: {
  fromValue: Dayjs;
  toValue: Dayjs;
  setFrom: (d: Dayjs) => void;
  setTo: (d: Dayjs) => void;
  /** Extra inline filters rendered to the right of the date pickers. */
  extra?: React.ReactNode;
}) {
  const { t } = useTranslate('reports');
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3, alignItems: 'center' }}>
      <DatePicker
        label={t('common.from')}
        value={fromValue}
        onChange={(v) => v && setFrom(v)}
        format="YYYY-MM-DD"
        slotProps={{ textField: { sx: { width: 180 } } }}
      />
      <DatePicker
        label={t('common.to')}
        value={toValue}
        onChange={(v) => v && setTo(v)}
        format="YYYY-MM-DD"
        slotProps={{ textField: { sx: { width: 180 } } }}
      />
      {extra}
    </Box>
  );
}

// ----------------------------------------------------------------------

export function KpiTile({
  label,
  value,
  color,
  sublabel,
}: {
  label: string;
  value: string | number;
  color?: string;
  sublabel?: string;
}) {
  return (
    <Card sx={{ p: 2.5, flex: '1 1 0', minWidth: 180 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="h4" sx={{ mt: 0.5, color }}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </Typography>
      {sublabel && (
        <Typography variant="caption" sx={{ color: 'text.disabled', mt: 0.25, display: 'block' }}>
          {sublabel}
        </Typography>
      )}
    </Card>
  );
}

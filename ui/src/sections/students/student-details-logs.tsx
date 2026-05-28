import type { IStudentItem } from 'src/types/student';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';

import { fDateTime } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

// ----------------------------------------------------------------------

type Props = { student: IStudentItem };

type LogEntry = {
  key: string;
  title: string;
  time?: string | null;
  detail?: string;
  icon: string;
  color: string;
};

export function StudentDetailsLogs({ student }: Props) {
  const { t } = useTranslate('students');

  const entries: LogEntry[] = [];

  if (student.graduatedAt) {
    entries.push({
      key: 'graduated',
      title: t('details.logs.graduated'),
      time: student.graduatedAt,
      icon: 'solar:check-circle-bold',
      color: 'info.main',
    });
  }
  if (student.fired && student.firedAt) {
    entries.push({
      key: 'fired',
      title: t('details.logs.fired'),
      time: student.firedAt,
      detail: student.fireReason,
      icon: 'solar:danger-bold',
      color: 'error.main',
    });
  }
  if (student.rejectedAt) {
    entries.push({
      key: 'rejected',
      title: t('details.logs.rejected'),
      time: student.rejectedAt,
      detail: student.rejectionReason,
      icon: 'solar:forbidden-circle-bold',
      color: 'error.main',
    });
  }
  if (student.acceptedAt) {
    entries.push({
      key: 'accepted',
      title: t('details.logs.accepted'),
      time: student.acceptedAt,
      icon: 'solar:check-circle-bold',
      color: 'success.main',
    });
  }
  entries.push({
    key: 'created',
    title: t('details.logs.created'),
    time: student.createdAt,
    icon: 'solar:user-plus-bold',
    color: 'primary.main',
  });

  // Newest first.
  const sorted = entries
    .filter((e) => e.time)
    .sort((a, b) => new Date(b.time!).getTime() - new Date(a.time!).getTime());

  return (
    <Card sx={{ p: 3 }}>
      <Typography variant="subtitle1" sx={{ mb: 3 }}>
        {t('details.logs.title')}
      </Typography>

      {sorted.length === 0 ? (
        <EmptyContent title={t('details.logs.empty')} sx={{ py: 6 }} />
      ) : (
        <Box sx={{ position: 'relative' }}>
          {sorted.map((entry, index) => (
            <Box key={entry.key} sx={{ display: 'flex', gap: 2, pb: index === sorted.length - 1 ? 0 : 3 }}>
              {/* Marker + connecting line */}
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    display: 'flex',
                    borderRadius: '50%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: entry.color,
                    bgcolor: (theme) => theme.vars.palette.background.neutral,
                  }}
                >
                  <Iconify icon={entry.icon as any} width={20} />
                </Box>
                {index !== sorted.length - 1 && (
                  <Box sx={{ flex: 1, width: '2px', my: 0.5, bgcolor: 'divider' }} />
                )}
              </Box>

              <Box sx={{ pt: 0.5 }}>
                <Typography variant="subtitle2">{entry.title}</Typography>
                <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                  {fDateTime(entry.time)}
                </Typography>
                {entry.detail && (
                  <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
                    {t('details.logs.reasonPrefix', { reason: entry.detail })}
                  </Typography>
                )}
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Card>
  );
}

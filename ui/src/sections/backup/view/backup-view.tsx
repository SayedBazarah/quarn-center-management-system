import { useRef, useState } from 'react';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';

import { paths } from 'src/routes/paths';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';
import { restoreBackup, downloadBackup } from 'src/actions/backup';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

// ----------------------------------------------------------------------

export function BackupView() {
  const { t } = useTranslate(['backup', 'common']);

  const confirmRestore = useBoolean();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [downloading, setDownloading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadBackup();
      toast.success(t('download.success'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('download.failed'));
    } finally {
      setDownloading(false);
    }
  };

  // Picking a file just stages it; the actual restore waits for confirmation.
  const handlePickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = ''; // allow re-selecting the same file later
    if (file) {
      setPendingFile(file);
      confirmRestore.onTrue();
    }
  };

  const handleRestore = async () => {
    if (!pendingFile) return;
    setRestoring(true);
    try {
      await restoreBackup(pendingFile);
      confirmRestore.onFalse();
      setPendingFile(null);
      toast.success(t('restore.success'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('restore.failed'));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('title')}
        links={[{ name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root }, { name: t('title') }]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Box
        sx={{
          gap: 3,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
        }}
      >
        {/* Download */}
        <Card>
          <CardHeader
            title={t('download.title')}
            avatar={<Iconify icon="eva:cloud-download-fill" width={28} />}
          />
          <Stack spacing={2.5} sx={{ p: 3 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('download.description')}
            </Typography>
            <Box>
              <Button
                variant="contained"
                loading={downloading}
                onClick={handleDownload}
                startIcon={<Iconify icon="solar:download-bold" />}
              >
                {t('download.button')}
              </Button>
            </Box>
          </Stack>
        </Card>

        {/* Restore */}
        <Card>
          <CardHeader
            title={t('restore.title')}
            avatar={<Iconify icon="eva:cloud-upload-fill" width={28} />}
          />
          <Stack spacing={2.5} sx={{ p: 3 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('restore.description')}
            </Typography>
            <Alert severity="warning" sx={{ py: 0.5 }}>
              {t('restore.warning')}
            </Alert>
            <Box>
              <Button
                color="warning"
                variant="contained"
                onClick={() => fileInputRef.current?.click()}
                startIcon={<Iconify icon="solar:import-bold" />}
              >
                {t('restore.button')}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={handlePickFile}
              />
            </Box>
          </Stack>
        </Card>
      </Box>

      <ConfirmDialog
        open={confirmRestore.value}
        onClose={() => {
          confirmRestore.onFalse();
          setPendingFile(null);
        }}
        title={t('restore.confirmTitle')}
        content={
          <Stack spacing={1.5}>
            <Typography variant="body2">{t('restore.confirmBody')}</Typography>
            {pendingFile && (
              <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                {pendingFile.name}
              </Typography>
            )}
          </Stack>
        }
        action={
          <Button variant="contained" color="error" loading={restoring} onClick={handleRestore}>
            {t('restore.confirmAction')}
          </Button>
        }
      />
    </DashboardContent>
  );
}

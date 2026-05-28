import type { ToastMessage } from './toast';

import { useState, useEffect, useCallback } from 'react';

import Alert from '@mui/material/Alert';
import MuiSnackbar from '@mui/material/Snackbar';

import { subscribeToast } from './toast';

// ----------------------------------------------------------------------

/**
 * Host that renders queued `toast.*()` messages. Mount once near the app root.
 * One message is shown at a time; a new one replaces the current.
 */
export function Snackbar() {
  const [current, setCurrent] = useState<ToastMessage | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(
    () =>
      subscribeToast((toast) => {
        setCurrent(toast);
        setOpen(true);
      }),
    []
  );

  const handleClose = useCallback((_event?: unknown, reason?: string) => {
    if (reason === 'clickaway') return;
    setOpen(false);
  }, []);

  return (
    <MuiSnackbar
      key={current?.id}
      open={open}
      autoHideDuration={4000}
      onClose={handleClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
    >
      <Alert
        onClose={handleClose}
        severity={current?.severity ?? 'info'}
        variant="filled"
        sx={{ width: 1, boxShadow: 8 }}
      >
        {current?.message}
      </Alert>
    </MuiSnackbar>
  );
}

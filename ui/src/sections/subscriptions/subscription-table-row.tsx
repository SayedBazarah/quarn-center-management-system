import type { ISubscriptionRow } from 'src/types/payment';

import { Trans } from 'react-i18next';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';

import { RouterLink } from 'src/routes/components';

import { fDate } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

// ----------------------------------------------------------------------

type Props = {
  row: ISubscriptionRow;
  detailsHref: string;
  canCollect: boolean;
  onCollect: () => void;
  onUndo: () => void;
};

export function SubscriptionTableRow({ row, detailsHref, canCollect, onCollect, onUndo }: Props) {
  const confirmUndo = useBoolean();
  const { t } = useTranslate(['subscriptions', 'common']);
  const { student, fee, paid, amount, payment } = row;
  const arrears = row.unpaidPastMonths ?? 0;

  const renderConfirmUndo = () => (
    <ConfirmDialog
      open={confirmUndo.value}
      onClose={confirmUndo.onFalse}
      title={t('undo.title')}
      content={
        <Trans
          i18nKey="undo.content"
          ns="subscriptions"
          values={{ name: student.name }}
          components={{ strong: <strong /> }}
        />
      }
      action={
        <Button
          variant="contained"
          color="error"
          onClick={() => {
            onUndo();
            confirmUndo.onFalse();
          }}
        >
          {t('common:actions.undo')}
        </Button>
      }
    />
  );

  return (
    <>
      <TableRow hover>
        <TableCell>
          <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
            <Avatar alt={student.name} src={student.avatar}>
              {student.name.charAt(0).toUpperCase()}
            </Avatar>

            <Stack sx={{ typography: 'body2', flex: '1 1 auto', alignItems: 'flex-start' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Link
                  component={RouterLink}
                  href={detailsHref}
                  color="inherit"
                  sx={{ cursor: 'pointer' }}
                >
                  {student.name}
                </Link>
                {arrears > 0 && (
                  <Tooltip title={t('arrears.tooltip', { count: arrears })} arrow>
                    <Label color="error" variant="soft">
                      {t('arrears.badge', { count: arrears })}
                    </Label>
                  </Tooltip>
                )}
              </Box>
              <Box component="span" sx={{ color: 'text.disabled' }}>
                {student.phone}
              </Box>
            </Stack>
          </Box>
        </TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>{student.branchId?.name ?? '—'}</TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>{student.shiftId?.name ?? '—'}</TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>
          {paid ? amount.toLocaleString() : fee.toLocaleString()}
        </TableCell>

        <TableCell>
          <Label variant="soft" color={paid ? 'success' : 'warning'}>
            {paid ? t('common:status.paid') : t('common:status.unpaid')}
          </Label>
        </TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
          {paid && payment ? (
            <Stack sx={{ typography: 'caption' }}>
              <Box component="span">{payment.collectedBy?.name ?? t('common:misc.unknown')}</Box>
              <Box component="span" sx={{ color: 'text.disabled' }}>
                {fDate(payment.collectedAt)}
              </Box>
            </Stack>
          ) : (
            '—'
          )}
        </TableCell>

        <TableCell align="right">
          {paid ? (
            canCollect && (
              <Tooltip title={t('undo.tooltip')} placement="top" arrow>
                <IconButton color="default" onClick={confirmUndo.onTrue}>
                  <Iconify icon="solar:trash-bin-trash-bold" />
                </IconButton>
              </Tooltip>
            )
          ) : (
            <Button
              size="small"
              variant="contained"
              color="primary"
              startIcon={<Iconify icon="solar:bill-list-bold" />}
              onClick={onCollect}
              disabled={!canCollect}
            >
              {t('common:actions.collect')}
            </Button>
          )}
        </TableCell>
      </TableRow>

      {renderConfirmUndo()}
    </>
  );
}

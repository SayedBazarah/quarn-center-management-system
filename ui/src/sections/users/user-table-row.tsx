import type { IUserItem } from 'src/types/user';

import { Trans } from 'react-i18next';
import { useBoolean, usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import MenuList from '@mui/material/MenuList';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import Checkbox from '@mui/material/Checkbox';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';

import { RouterLink } from 'src/routes/components';

import { useTranslate } from 'src/locales';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { CustomPopover } from 'src/components/custom-popover';

import { getRoleColor } from './utils';

// ----------------------------------------------------------------------

type Props = {
  row: IUserItem;
  selected: boolean;
  detailsHref: string;
  onSelectRow: () => void;
  onDeleteRow: () => void;
};

export function UserTableRow({ row, selected, detailsHref, onSelectRow, onDeleteRow }: Props) {
  const { t } = useTranslate(['users', 'common']);
  const menuActions = usePopover();
  const confirmDialog = useBoolean();

  const branchLabel =
    row.branchIds.length === 0
      ? t('list.allBranches')
      : row.branchIds.map((b) => b.name).join(', ');

  const renderMenuActions = () => (
    <CustomPopover
      open={menuActions.open}
      anchorEl={menuActions.anchorEl}
      onClose={menuActions.onClose}
      slotProps={{ arrow: { placement: 'right-top' } }}
    >
      <MenuList>
        <li>
          <MenuItem component={RouterLink} href={detailsHref} onClick={() => menuActions.onClose()}>
            <Iconify icon="solar:eye-bold" />
            {t('common:actions.viewDetails')}
          </MenuItem>
        </li>

        <MenuItem
          onClick={() => {
            confirmDialog.onTrue();
            menuActions.onClose();
          }}
          sx={{ color: 'error.main' }}
        >
          <Iconify icon="solar:trash-bin-trash-bold" />
          {t('common:actions.delete')}
        </MenuItem>
      </MenuList>
    </CustomPopover>
  );

  const renderConfirmDialog = () => (
    <ConfirmDialog
      open={confirmDialog.value}
      onClose={confirmDialog.onFalse}
      title={t('common:delete.title')}
      content={
        <Trans
          i18nKey="delete.confirmSingle"
          ns="common"
          values={{ name: row.name }}
          components={{ strong: <strong /> }}
        />
      }
      action={
        <Button variant="contained" color="error" onClick={onDeleteRow}>
          {t('common:actions.delete')}
        </Button>
      }
    />
  );

  return (
    <>
      <TableRow hover selected={selected} aria-checked={selected} tabIndex={-1}>
        <TableCell padding="checkbox">
          <Checkbox
            checked={selected}
            onClick={onSelectRow}
            slotProps={{ input: { id: `${row.id}-checkbox`, 'aria-label': `${row.id} checkbox` } }}
          />
        </TableCell>

        <TableCell>
          <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
            <Avatar alt={row.name}>{row.name.charAt(0).toUpperCase()}</Avatar>

            <Stack sx={{ typography: 'body2', flex: '1 1 auto', alignItems: 'flex-start' }}>
              <Link component={RouterLink} href={detailsHref} color="inherit" sx={{ cursor: 'pointer' }}>
                {row.name}
              </Link>
              <Box component="span" sx={{ color: 'text.disabled' }}>
                @{row.username}
              </Box>
            </Stack>
          </Box>
        </TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>
          {row.email || row.phone || '—'}
        </TableCell>

        <TableCell>
          <Label variant="soft" color={getRoleColor(row.roleId?.name)}>
            {row.roleId?.name
              ? t(`common:roles.names.${row.roleId.name}`, { defaultValue: row.roleId.name })
              : '—'}
          </Label>
        </TableCell>

        <TableCell
          sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {branchLabel}
        </TableCell>

        <TableCell>
          <Box sx={{ gap: 0.5, display: 'flex', flexWrap: 'wrap' }}>
            {row.status === 'PENDING' ? (
              <Label variant="soft" color="warning">
                {t('status.pending')}
              </Label>
            ) : (
              <Label variant="soft" color={row.isActive ? 'success' : 'default'}>
                {row.isActive ? t('common:status.active') : t('common:status.inactive')}
              </Label>
            )}
            {row.status !== 'PENDING' && row.pendingChange && (
              <Tooltip title={t('status.pendingChangeTip')} arrow>
                <Label variant="soft" color="info">
                  {t('status.pendingChange')}
                </Label>
              </Tooltip>
            )}
          </Box>
        </TableCell>

        <TableCell>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
            <Tooltip title={t('common:actions.viewDetails')} placement="top" arrow>
              <IconButton component={RouterLink} href={detailsHref}>
                <Iconify icon="solar:eye-bold" />
              </IconButton>
            </Tooltip>

            <IconButton color={menuActions.open ? 'inherit' : 'default'} onClick={menuActions.onOpen}>
              <Iconify icon="eva:more-vertical-fill" />
            </IconButton>
          </Box>
        </TableCell>
      </TableRow>

      {renderMenuActions()}
      {renderConfirmDialog()}
    </>
  );
}

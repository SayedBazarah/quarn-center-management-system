import type { IStudentItem } from 'src/types/student';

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

import { usePermissions } from 'src/auth/hooks';

// ----------------------------------------------------------------------

type Props = {
  row: IStudentItem;
  selected: boolean;
  detailsHref: string;
  onSelectRow: () => void;
  onDeleteRow: () => void;
  onReviewRow: () => void;
};

export function StudentTableRow({
  row,
  selected,
  detailsHref,
  onSelectRow,
  onDeleteRow,
  onReviewRow,
}: Props) {
  const { t } = useTranslate(['students', 'common']);

  const menuActions = usePopover();
  const confirmDialog = useBoolean();

  const { has, isSuperAdmin, userId } = usePermissions();
  // Re-review reopens a student for the approval queue. Approvers (ACCEPT.STUDENT
  // / Owner) may re-review any rejected OR dropped-out student; a Supervisor may
  // resubmit only a REJECTED student they themselves registered.
  const isApprover = isSuperAdmin || has('ACCEPT.STUDENT');
  const canReview = has('REVIEW.STUDENT') && (
    isApprover
      ? row.status === 'REJECTED' || row.status === 'DROPOUT'
      : row.status === 'REJECTED' && !!row.createdBy && row.createdBy === userId
  );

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

        {canReview && (
          <MenuItem
            onClick={() => {
              onReviewRow();
              menuActions.onClose();
            }}
          >
            <Iconify icon="solar:restart-bold" />
            {t('row.reReview')}
          </MenuItem>
        )}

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
            <Avatar alt={row.name} src={row.avatar}>
              {row.name.charAt(0).toUpperCase()}
            </Avatar>

            <Stack sx={{ typography: 'body2', flex: '1 1 auto', alignItems: 'flex-start' }}>
              <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                <Link component={RouterLink} href={detailsHref} color="inherit" sx={{ cursor: 'pointer' }}>
                  {row.name}
                </Link>
                {row.isLate && (
                  <Label variant="soft" color="error">
                    {t('row.late')}
                  </Label>
                )}
              </Box>
              <Box component="span" sx={{ color: 'text.disabled' }}>
                {row.phone}
              </Box>
            </Stack>
          </Box>
        </TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.branchId?.name ?? '—'}</TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.shiftId?.name ?? '—'}</TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.levelName || '—'}</TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.levelTeacher || '—'}</TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.levelAdmin || '—'}</TableCell>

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

import type { IUserItem } from 'src/types/user';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';

import { fDate, fDateTime } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { acceptUser, rejectUser } from 'src/actions/user';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

import { RejectReasonDialog } from './reject-reason-dialog';

// ----------------------------------------------------------------------

type Props = {
  users: IUserItem[];
  loading: boolean;
  error: string | null;
  onChanged: () => void;
};

type RejectKind = { user: IUserItem; kind: 'new' | 'edit' } | null;

const DIFF_FIELDS: Array<{ key: string; labelKey: string }> = [
  { key: 'name', labelKey: 'common:fields.fullName' },
  { key: 'username', labelKey: 'common:fields.username' },
  { key: 'email', labelKey: 'common:fields.email' },
  { key: 'phone', labelKey: 'common:fields.phoneNumber' },
  { key: 'nationalId', labelKey: 'common:fields.nationalId' },
];

export function ApprovalsUsersTab({ users, loading, error, onChanged }: Props) {
  const { t } = useTranslate(['approvals', 'common', 'users']);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<RejectKind>(null);

  const pendingNew = users.filter((u) => u.status === 'PENDING' && !u.pendingChange);
  const pendingEdits = users.filter((u) => !!u.pendingChange);

  const handleAccept = async (user: IUserItem) => {
    setBusyId(user.id);
    try {
      await acceptUser(user.id);
      toast.success(t('users.toast.accepted', { name: user.name }));
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('users.toast.acceptFailed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (reason: string) => {
    if (!rejectTarget) return;
    try {
      await rejectUser(rejectTarget.user.id, reason);
      toast.success(t('users.toast.rejected', { name: rejectTarget.user.name }));
      setRejectTarget(null);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('users.toast.rejectFailed'));
    }
  };

  const renderEditCard = (user: IUserItem) => {
    const change = user.pendingChange!;
    const requester =
      typeof change.requestedBy === 'object' && change.requestedBy ? change.requestedBy.name : null;
    const changes = (change.changes ?? {}) as Record<string, unknown>;

    const scalarRows = DIFF_FIELDS.flatMap(({ key, labelKey }) => {
      const proposed = changes[key];
      if (proposed === undefined) return [];
      const current = (user as unknown as Record<string, unknown>)[key];
      if (proposed === current || (proposed === '' && !current)) return [];
      const display = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : String(v));
      return [{ label: t(labelKey as never), from: display(current), to: display(proposed) }];
    });

    const notes: string[] = [];
    if (changes.roleId && String(changes.roleId) !== String(user.roleId?._id ?? ''))
      notes.push(t('users.edit.roleChanged'));
    if (changes.branchIds !== undefined) notes.push(t('users.edit.branchesChanged'));
    if (changes.isActive !== undefined && changes.isActive !== user.isActive)
      notes.push(changes.isActive ? t('users.edit.enabled') : t('users.edit.disabled'));
    if (changes.password) notes.push(t('users.edit.passwordChanged'));

    const hasAnyDiff = scalarRows.length > 0 || notes.length > 0;

    return (
      <Card key={user.id} sx={{ p: 3 }}>
        <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
          <Avatar>{user.name.charAt(0).toUpperCase()}</Avatar>
          <Box sx={{ flex: '1 1 auto' }}>
            <Typography variant="subtitle1">{user.name}</Typography>
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              {user.username}
              {user.roleId?.name ? ` · ${user.roleId.name}` : ''}
            </Typography>
          </Box>
          <Label variant="soft" color="info">
            {t('users.edit.badge')}
          </Label>
        </Box>

        <Divider sx={{ my: 2.5, borderStyle: 'dashed' }} />

        {hasAnyDiff ? (
          <Stack spacing={1}>
            {scalarRows.map((row) => (
              <Box key={row.label} sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="body2" sx={{ width: 110, color: 'text.secondary' }}>
                  {row.label}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.disabled', textDecoration: 'line-through' }}>
                  {row.from}
                </Typography>
                <Iconify icon="eva:arrow-forward-fill" width={16} sx={{ color: 'text.disabled' }} />
                <Typography variant="subtitle2">{row.to}</Typography>
              </Box>
            ))}
            {notes.map((note) => (
              <Box key={note} sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
                <Iconify icon="solar:info-circle-bold" width={16} sx={{ color: 'info.main' }} />
                <Typography variant="body2">{note}</Typography>
              </Box>
            ))}
          </Stack>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.disabled' }}>
            {t('users.edit.diffEmpty')}
          </Typography>
        )}

        <Typography variant="caption" sx={{ mt: 2, display: 'block', color: 'text.disabled' }}>
          {requester ? t('users.edit.requestedBy', { name: requester }) : t('users.edit.requested')}
          {change.requestedAt ? ` · ${fDateTime(change.requestedAt)}` : ''}
        </Typography>

        <Box sx={{ mt: 2.5, gap: 1, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            color="success"
            startIcon={<Iconify icon="solar:check-circle-bold" />}
            loading={busyId === user.id}
            onClick={() => handleAccept(user)}
          >
            {t('common:actions.approve')}
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<Iconify icon="solar:close-circle-bold" />}
            disabled={busyId === user.id}
            onClick={() => setRejectTarget({ user, kind: 'edit' })}
          >
            {t('common:actions.reject')}
          </Button>
        </Box>
      </Card>
    );
  };

  if (loading) return <LoadingScreen />;

  if (error || (pendingNew.length === 0 && pendingEdits.length === 0)) {
    return (
      <Card>
        <EmptyContent
          title={error ?? t('users.emptyTitle')}
          description={error ? undefined : t('users.emptySubtitle')}
          sx={{ py: 8 }}
        />
      </Card>
    );
  }

  return (
    <>
      {pendingEdits.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {t('users.editsSectionTitle')}
          </Typography>
          <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
            {pendingEdits.map(renderEditCard)}
          </Box>
        </Box>
      )}

      {pendingNew.length > 0 && (
        <Box>
          {pendingEdits.length > 0 && (
            <Typography variant="h6" sx={{ mb: 2 }}>
              {t('users.newSectionTitle')}
            </Typography>
          )}
          <Card>
            <TableContainer sx={{ overflow: 'unset' }}>
              <Scrollbar>
                <Table sx={{ minWidth: 720 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('users.columns.user')}</TableCell>
                      <TableCell>{t('users.columns.role')}</TableCell>
                      <TableCell>{t('users.columns.created')}</TableCell>
                      <TableCell align="right">{t('users.columns.actions')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pendingNew.map((user) => (
                      <TableRow key={user.id} hover>
                        <TableCell>
                          <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                            <Avatar>{user.name.charAt(0).toUpperCase()}</Avatar>
                            <Box>
                              <Typography variant="subtitle2">{user.name}</Typography>
                              <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                                {user.username}
                              </Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>{user.roleId?.name ?? '—'}</TableCell>
                        <TableCell>
                          <Label variant="soft" color="warning">
                            {fDate(user.createdAt)}
                          </Label>
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ gap: 1, display: 'flex', justifyContent: 'flex-end' }}>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<Iconify icon="solar:check-circle-bold" />}
                              loading={busyId === user.id}
                              onClick={() => handleAccept(user)}
                            >
                              {t('common:actions.accept')}
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<Iconify icon="solar:close-circle-bold" />}
                              disabled={busyId === user.id}
                              onClick={() => setRejectTarget({ user, kind: 'new' })}
                            >
                              {t('common:actions.reject')}
                            </Button>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Scrollbar>
            </TableContainer>
          </Card>
        </Box>
      )}

      <RejectReasonDialog
        open={!!rejectTarget}
        title={
          rejectTarget
            ? t('rejectDialog.rejectUser', { name: rejectTarget.user.name })
            : t('rejectDialog.rejectUserFallback')
        }
        onClose={() => setRejectTarget(null)}
        onConfirm={handleReject}
      />
    </>
  );
}

import type { ILevelItem, ILevelMembership } from 'src/types/level';

import { Trans } from 'react-i18next';
import { useMemo, useState } from 'react';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { fDate } from 'src/utils/format-time';

import { useTranslate } from 'src/locales';
import { useGetUsers } from 'src/actions/user';
import { removeMember, useGetLevelMembers, updateMemberTeacher } from 'src/actions/level';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { LoadingScreen } from 'src/components/loading-screen';

import { usePermissions } from 'src/auth/hooks';

import { LevelRegisterDialog } from './level-register-dialog';

// ----------------------------------------------------------------------

type Props = { level: ILevelItem; onChanged?: () => void };

export function LevelDetailsMembers({ level, onChanged }: Props) {
  const { t } = useTranslate(['levels', 'common']);
  const { has } = usePermissions();
  const canManage = has('UPDATE.LEVEL');

  const { members, loading, refetch } = useGetLevelMembers(level.id);
  const { users } = useGetUsers();

  const registerDialog = useBoolean();
  const [toRemove, setToRemove] = useState<ILevelMembership | null>(null);

  const teacherOptions = useMemo(
    () => users.filter((u: any) => u.roleId?.name === 'Teacher'),
    [users]
  );

  const handleChangeTeacher = async (memberId: string, teacherId: string) => {
    try {
      await updateMemberTeacher(level.id, memberId, teacherId);
      toast.success(t('members.toast.teacherChanged'));
      refetch();
      onChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('members.toast.failed'));
    }
  };

  const handleRemove = async () => {
    if (!toRemove) return;
    try {
      await removeMember(level.id, toRemove.id);
      toast.success(t('members.toast.removed'));
      setToRemove(null);
      refetch();
      onChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('members.toast.failed'));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <>
      <Card>
        <CardHeader
          title={t('details.tabs.members')}
          action={
            canManage && (
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={registerDialog.onTrue}
              >
                {t('members.registerButton')}
              </Button>
            )
          }
        />

        {members.length === 0 ? (
          <EmptyContent
            title={t('members.empty.title')}
            description={t('members.empty.subtitle')}
            sx={{ py: 8 }}
          />
        ) : (
          <Scrollbar>
            <Table sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow>
                  <TableCell>{t('members.columns.student')}</TableCell>
                  <TableCell>{t('members.columns.teacher')}</TableCell>
                  <TableCell>{t('members.columns.joined')}</TableCell>
                  <TableCell align="right" />
                </TableRow>
              </TableHead>

              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.id} hover>
                    <TableCell>
                      <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                        <Avatar alt={m.studentId?.name} src={m.studentId?.avatar}>
                          {m.studentId?.name?.charAt(0).toUpperCase()}
                        </Avatar>
                        <Stack sx={{ typography: 'body2' }}>
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.student.details(m.studentId?._id)}
                            color="inherit"
                            variant="body2"
                          >
                            {m.studentId?.name}
                          </Link>
                          <Box component="span" sx={{ color: 'text.disabled', typography: 'caption' }}>
                            {m.studentId?.phone}
                          </Box>
                        </Stack>
                      </Box>
                    </TableCell>

                    <TableCell sx={{ minWidth: 200 }}>
                      {canManage ? (
                        <Select
                          size="small"
                          value={m.teacherId?._id ?? ''}
                          onChange={(e) => handleChangeTeacher(m.id, e.target.value)}
                          sx={{ minWidth: 180 }}
                        >
                          {/* Keep the current teacher selectable even if not in the options. */}
                          {m.teacherId &&
                            !teacherOptions.some((o: any) => (o._id ?? o.id) === m.teacherId?._id) && (
                              <MenuItem value={m.teacherId._id}>{m.teacherId.name}</MenuItem>
                            )}
                          {teacherOptions.map((u: any) => (
                            <MenuItem key={u._id ?? u.id} value={u._id ?? u.id}>
                              {u.name}
                            </MenuItem>
                          ))}
                        </Select>
                      ) : (
                        m.teacherId?.name ?? '—'
                      )}
                    </TableCell>

                    <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                      {fDate(m.joinedAt)}
                    </TableCell>

                    <TableCell align="right">
                      {canManage && (
                        <IconButton color="error" onClick={() => setToRemove(m)}>
                          <Iconify icon="solar:trash-bin-trash-bold" />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Scrollbar>
        )}
      </Card>

      <LevelRegisterDialog
        open={registerDialog.value}
        levelId={level.id}
        onClose={registerDialog.onFalse}
        onSuccess={() => {
          registerDialog.onFalse();
          refetch();
          onChanged?.();
        }}
      />

      <ConfirmDialog
        open={!!toRemove}
        onClose={() => setToRemove(null)}
        title={t('members.removeConfirm.title')}
        content={
          <Trans
            t={t}
            i18nKey="members.removeConfirm.content"
            values={{ name: toRemove?.studentId?.name ?? '' }}
            components={{ strong: <strong /> }}
          />
        }
        action={
          <Button variant="contained" color="error" onClick={handleRemove}>
            {t('members.remove')}
          </Button>
        }
      />
    </>
  );
}

import type { IUserItem } from 'src/types/user';

import { useMemo } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { useGetRole } from 'src/actions/user';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

// ----------------------------------------------------------------------

type Props = { user: IUserItem };

export function UserDetailsPermissions({ user }: Props) {
  const { role, loading } = useGetRole(user.roleId?._id);

  const grouped = useMemo(() => {
    const groups: Record<string, { code: string; name: string }[]> = {};
    (role?.permissions ?? []).forEach((p) => {
      (groups[p.group] ??= []).push({ code: p.code, name: p.name });
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [role]);

  if (loading) {
    return <LoadingScreen />;
  }

  if (role?.isSuperAdmin) {
    return (
      <Card sx={{ p: 3 }}>
        <Alert
          severity="warning"
          icon={<Iconify icon="solar:shield-keyhole-bold-duotone" />}
          sx={{ alignItems: 'center' }}
        >
          <Typography variant="subtitle2">Super administrator</Typography>
          The <strong>{role.name}</strong> role bypasses all permission checks and has full access to
          every part of the system.
        </Alert>
      </Card>
    );
  }

  if (!role || grouped.length === 0) {
    return (
      <Card>
        <EmptyContent title="No permissions" description="This role has no permissions assigned." sx={{ py: 8 }} />
      </Card>
    );
  }

  const total = role.permissions.length;

  return (
    <Card sx={{ p: 3 }}>
      <Box sx={{ mb: 3, gap: 1, display: 'flex', alignItems: 'center' }}>
        <Iconify icon="solar:shield-keyhole-bold-duotone" sx={{ color: 'primary.main' }} />
        <Typography variant="subtitle1">{role.name}</Typography>
        <Label color="primary">{total} permissions</Label>
      </Box>

      {role.description && (
        <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
          {role.description}
        </Typography>
      )}

      <Stack spacing={3} divider={<Divider sx={{ borderStyle: 'dashed' }} />}>
        {grouped.map(([group, permissions]) => (
          <Box key={group}>
            <Typography variant="subtitle2" sx={{ mb: 1.5, textTransform: 'capitalize' }}>
              {group}
            </Typography>
            <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
              {permissions.map((permission) => (
                <Label
                  key={permission.code}
                  variant="soft"
                  color="default"
                  startIcon={<Iconify icon="solar:check-circle-bold" />}
                >
                  {permission.name}
                </Label>
              ))}
            </Box>
          </Box>
        ))}
      </Stack>
    </Card>
  );
}

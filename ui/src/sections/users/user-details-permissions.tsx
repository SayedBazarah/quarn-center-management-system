import type { IUserItem } from 'src/types/user';

import { useMemo } from 'react';
import { Trans } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { useTranslate } from 'src/locales';
import { useGetRole } from 'src/actions/user';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

// ----------------------------------------------------------------------

type Props = { user: IUserItem };

export function UserDetailsPermissions({ user }: Props) {
  const { t } = useTranslate(['users', 'common']);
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

  // Translate role/permission text that originates as English from the API
  // catalog. defaultValue keeps the English fallback if a key isn't translated
  // (e.g. a custom role name added in the DB).
  const roleNameLabel = role
    ? t(`common:roles.names.${role.name}`, { defaultValue: role.name })
    : '';
  const roleDescLabel = role?.description
    ? t(`common:roles.descriptions.${role.name}`, { defaultValue: role.description })
    : '';

  if (role?.isSuperAdmin) {
    return (
      <Card sx={{ p: 3 }}>
        <Alert
          severity="warning"
          icon={<Iconify icon="solar:shield-keyhole-bold-duotone" />}
          sx={{ alignItems: 'center' }}
        >
          <Typography variant="subtitle2">{t('details.permissions.superAdmin')}</Typography>
          <Trans
            i18nKey="details.permissions.superAdminDesc"
            ns="users"
            values={{ role: roleNameLabel }}
            components={{ strong: <strong /> }}
          />
        </Alert>
      </Card>
    );
  }

  if (!role || grouped.length === 0) {
    return (
      <Card>
        <EmptyContent
          title={t('details.permissions.noneTitle')}
          description={t('details.permissions.noneSubtitle')}
          sx={{ py: 8 }}
        />
      </Card>
    );
  }

  const total = role.permissions.length;

  return (
    <Card sx={{ p: 3 }}>
      <Box sx={{ mb: 3, gap: 1, display: 'flex', alignItems: 'center' }}>
        <Iconify icon="solar:shield-keyhole-bold-duotone" sx={{ color: 'primary.main' }} />
        <Typography variant="subtitle1">{roleNameLabel}</Typography>
        <Label color="primary">{t('details.permissions.countSuffix', { count: total })}</Label>
      </Box>

      {roleDescLabel && (
        <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
          {roleDescLabel}
        </Typography>
      )}

      <Stack spacing={3} divider={<Divider sx={{ borderStyle: 'dashed' }} />}>
        {grouped.map(([group, permissions]) => (
          <Box key={group}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              {t(`details.permissions.groups.${group}`, { defaultValue: group })}
            </Typography>
            <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
              {permissions.map((permission) => (
                <Label
                  key={permission.code}
                  variant="soft"
                  color="default"
                  startIcon={<Iconify icon="solar:check-circle-bold" />}
                >
                  {t(`details.permissions.names.${permission.code}`, {
                    defaultValue: permission.name,
                  })}
                </Label>
              ))}
            </Box>
          </Box>
        ))}
      </Stack>
    </Card>
  );
}

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { useAuthContext } from 'src/auth/hooks';

// ----------------------------------------------------------------------

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <Box
      sx={{
        gap: 1.5,
        display: 'grid',
        gridTemplateColumns: { xs: '120px 1fr', sm: '160px 1fr' },
        alignItems: 'center',
      }}
    >
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="subtitle2">{value ?? '—'}</Typography>
    </Box>
  );
}

export function AccountView() {
  const { t } = useTranslate(['account', 'common']);
  const { user } = useAuthContext();

  if (!user) return null;

  const displayName: string = user.displayName ?? user.name ?? user.username ?? '';
  const photoURL: string | undefined = user.photoURL ?? user.avatar ?? undefined;
  const roleName: string = user.role?.name ?? user.roleName ?? '';
  const branchNames: string[] = Array.isArray(user.branchIds)
    ? user.branchIds
        .map((b: any) => (typeof b === 'string' ? b : b?.name))
        .filter((s: unknown): s is string => typeof s === 'string' && !!s)
    : [];

  const translatedRole = roleName
    ? t(`common:roles.names.${roleName}`, { defaultValue: roleName })
    : '';
  const branchesLabel = branchNames.length
    ? branchNames.join(', ')
    : t('fields.allBranches');

  return (
    <DashboardContent maxWidth="md">
      <CustomBreadcrumbs
        heading={t('title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('title') },
        ]}
        action={
          <Button
            component={RouterLink}
            href={paths.dashboard.changePassword}
            variant="contained"
            startIcon={<Iconify icon="solar:shield-keyhole-bold-duotone" />}
          >
            {t('changePassword.title')}
          </Button>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Card sx={{ p: { xs: 3, md: 4 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={3}
          sx={{ alignItems: { sm: 'center' }, mb: 4 }}
        >
          <Avatar src={photoURL} alt={displayName} sx={{ width: 96, height: 96 }}>
            {displayName?.charAt(0).toUpperCase()}
          </Avatar>

          <Box sx={{ flex: '1 1 auto' }}>
            <Typography variant="h5">{displayName}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {user.email ?? user.username ?? ''}
            </Typography>
            {translatedRole && (
              <Label color="primary" variant="soft" sx={{ mt: 1 }}>
                {translatedRole}
              </Label>
            )}
          </Box>
        </Stack>

        <Divider sx={{ borderStyle: 'dashed', mb: 3 }} />

        <Typography variant="subtitle1" sx={{ mb: 2 }}>
          {t('subtitle')}
        </Typography>

        <Stack spacing={2}>
          <DetailRow label={t('fields.fullName')} value={user.name ?? user.displayName} />
          <DetailRow label={t('fields.username')} value={user.username} />
          <DetailRow label={t('fields.email')} value={user.email} />
          <DetailRow label={t('fields.phone')} value={user.phone} />
          <DetailRow label={t('fields.role')} value={translatedRole} />
          <DetailRow label={t('fields.branches')} value={branchesLabel} />
          {user.gender && (
            <DetailRow
              label={t('fields.gender')}
              value={t(`common:genders.${String(user.gender).toLowerCase()}`, {
                defaultValue: user.gender,
              })}
            />
          )}
          {user.nationalId && (
            <DetailRow label={t('fields.nationalId')} value={user.nationalId} />
          )}
        </Stack>
      </Card>
    </DashboardContent>
  );
}

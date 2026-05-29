import type { AccountDrawerProps } from './components/account-drawer';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

export const _account: AccountDrawerProps['data'] = [
  {
    label: 'accountDetails',
    href: paths.dashboard.account,
    icon: <Iconify icon="custom:profile-duotone" />,
  },
  {
    label: 'changePassword',
    href: paths.dashboard.changePassword,
    icon: <Iconify icon="solar:shield-keyhole-bold-duotone" />,
  },
];

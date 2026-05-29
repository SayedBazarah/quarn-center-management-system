import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

import { paths } from 'src/routes/paths';
import { useUrlTab } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { SubscriptionMonthlyList } from '../subscription-monthly-list';
import { SubscriptionRegistrationList } from '../subscription-registration-list';

// ----------------------------------------------------------------------

/**
 * Two-tab wrapper for the Subscriptions area:
 *  - Monthly plan: recurring monthly subscription collection.
 *  - Registration fees: one-time per-student registration fee collection.
 *
 * The active tab is URL-backed via useUrlTab (`?tab=monthly|registration`)
 * so a refresh keeps the user on the same view.
 */
export function SubscriptionsListView() {
  const { t } = useTranslate(['subscriptions', 'common']);
  const topTab = useUrlTab('monthly');

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={t('list.title')}
        links={[
          { name: t('common:breadcrumbs.dashboard'), href: paths.dashboard.root },
          { name: t('list.title') },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Tabs value={topTab.value} onChange={topTab.onChange} sx={{ mb: 3 }}>
        <Tab
          value="monthly"
          label={t('list.topTabs.monthly')}
          icon={<Iconify icon="solar:bill-list-bold-duotone" />}
          iconPosition="start"
        />
        <Tab
          value="registration"
          label={t('list.topTabs.registration')}
          icon={<Iconify icon="solar:user-plus-bold" />}
          iconPosition="start"
        />
      </Tabs>

      {topTab.value === 'monthly' && <SubscriptionMonthlyList />}
      {topTab.value === 'registration' && <SubscriptionRegistrationList />}
    </DashboardContent>
  );
}

import { useTranslate } from 'src/locales';

import { AnalyticsOverviewView } from 'src/sections/analytics/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['nav', 'common']);
  const title = `${t('items.analytics')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <AnalyticsOverviewView />
    </>
  );
}

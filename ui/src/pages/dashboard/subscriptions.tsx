import { useTranslate } from 'src/locales';

import { SubscriptionsListView } from 'src/sections/subscriptions/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['subscriptions', 'common']);
  const title = `${t('list.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <SubscriptionsListView />
    </>
  );
}

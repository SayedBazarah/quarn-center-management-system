import { useTranslate } from 'src/locales';

import { AccountView } from 'src/sections/account/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['account', 'common']);
  const title = `${t('title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <AccountView />
    </>
  );
}

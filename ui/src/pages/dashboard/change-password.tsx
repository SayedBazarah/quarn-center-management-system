import { useTranslate } from 'src/locales';

import { ChangePasswordView } from 'src/sections/account/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['account', 'common']);
  const title = `${t('changePassword.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <ChangePasswordView />
    </>
  );
}

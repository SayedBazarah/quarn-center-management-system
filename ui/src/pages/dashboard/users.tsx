import { useTranslate } from 'src/locales';

import { UsersListView } from 'src/sections/users/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['users', 'common']);
  const title = `${t('list.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <UsersListView />
    </>
  );
}

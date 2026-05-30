import { useTranslate } from 'src/locales';

import { LevelsListView } from 'src/sections/levels/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['levels', 'common']);
  const title = `${t('list.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <LevelsListView />
    </>
  );
}

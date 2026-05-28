import { useTranslate } from 'src/locales';

import { BranchesListView } from 'src/sections/branches/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['branches', 'common']);
  const title = `${t('list.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <BranchesListView />
    </>
  );
}

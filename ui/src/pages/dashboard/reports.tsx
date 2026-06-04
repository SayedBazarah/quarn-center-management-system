import { useTranslate } from 'src/locales';

import { ReportsView } from 'src/sections/reports/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['reports', 'common']);
  const title = `${t('groupTitle')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;
  return (
    <>
      <title>{title}</title>
      <ReportsView />
    </>
  );
}

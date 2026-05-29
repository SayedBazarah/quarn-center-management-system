import { useTranslate } from 'src/locales';

import { FinanceReportView } from 'src/sections/reports/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['reports', 'common']);
  const title = `${t('finance.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;
  return (
    <>
      <title>{title}</title>
      <FinanceReportView />
    </>
  );
}

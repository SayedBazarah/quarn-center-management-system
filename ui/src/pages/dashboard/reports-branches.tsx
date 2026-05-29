import { useTranslate } from 'src/locales';

import { BranchesReportView } from 'src/sections/reports/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['reports', 'common']);
  const title = `${t('branches.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;
  return (
    <>
      <title>{title}</title>
      <BranchesReportView />
    </>
  );
}

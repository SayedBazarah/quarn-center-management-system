import { useTranslate } from 'src/locales';

import { StudentsReportView } from 'src/sections/reports/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['reports', 'common']);
  const title = `${t('students.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;
  return (
    <>
      <title>{title}</title>
      <StudentsReportView />
    </>
  );
}

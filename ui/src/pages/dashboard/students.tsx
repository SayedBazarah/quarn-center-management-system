import { useTranslate } from 'src/locales';

import { StudentsListView } from 'src/sections/students/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['students', 'common']);
  const title = `${t('list.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <StudentsListView />
    </>
  );
}

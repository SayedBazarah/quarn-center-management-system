import { useTranslate } from 'src/locales';

import { CoursesListView } from 'src/sections/courses/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['courses', 'common']);
  const title = `${t('list.title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <CoursesListView />
    </>
  );
}

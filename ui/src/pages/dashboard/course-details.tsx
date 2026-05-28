import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';

import { CourseDetailsView } from 'src/sections/courses/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { id = '' } = useParams();
  const { t } = useTranslate(['courses', 'common']);
  const title = `${t('details.heading')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <CourseDetailsView id={id} />
    </>
  );
}

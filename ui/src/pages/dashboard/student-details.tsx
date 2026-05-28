import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';

import { StudentDetailsView } from 'src/sections/students/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { id = '' } = useParams();
  const { t } = useTranslate(['students', 'common']);
  const title = `${t('details.heading')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <StudentDetailsView id={id} />
    </>
  );
}

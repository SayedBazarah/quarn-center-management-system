import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';

import { LevelDetailsView } from 'src/sections/levels/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { id = '' } = useParams();
  const { t } = useTranslate(['levels', 'common']);
  const title = `${t('details.heading')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <LevelDetailsView id={id} />
    </>
  );
}

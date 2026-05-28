import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';

import { BranchDetailsView } from 'src/sections/branches/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { id = '' } = useParams();
  const { t } = useTranslate(['branches', 'common']);
  const title = `${t('details.heading')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <BranchDetailsView id={id} />
    </>
  );
}

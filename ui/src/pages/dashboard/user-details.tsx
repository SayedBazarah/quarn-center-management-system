import { useParams } from 'src/routes/hooks';

import { useTranslate } from 'src/locales';

import { UserDetailsView } from 'src/sections/users/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { id = '' } = useParams();
  const { t } = useTranslate(['users', 'common']);
  const title = `${t('details.heading')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <UserDetailsView id={id} />
    </>
  );
}

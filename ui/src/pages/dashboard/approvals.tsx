import { useTranslate } from 'src/locales';

import { ApprovalsView } from 'src/sections/approvals/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['approvals', 'common']);
  const title = `${t('title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;

  return (
    <>
      <title>{title}</title>

      <ApprovalsView />
    </>
  );
}

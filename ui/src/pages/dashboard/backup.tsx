import { useTranslate } from 'src/locales';

import { BackupView } from 'src/sections/backup/view';

// ----------------------------------------------------------------------

export default function Page() {
  const { t } = useTranslate(['backup', 'common']);
  const title = `${t('title')} | ${t('common:breadcrumbs.dashboard')} - ${t('common:app.name')}`;
  return (
    <>
      <title>{title}</title>
      <BackupView />
    </>
  );
}

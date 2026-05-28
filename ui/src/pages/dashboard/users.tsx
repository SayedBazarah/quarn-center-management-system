import { CONFIG } from 'src/global-config';

import { UsersListView } from 'src/sections/users/view';

// ----------------------------------------------------------------------

const metadata = { title: `Users | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <title>{metadata.title}</title>

      <UsersListView />
    </>
  );
}

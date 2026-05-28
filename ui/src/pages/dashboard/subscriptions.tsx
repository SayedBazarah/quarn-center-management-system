import { CONFIG } from 'src/global-config';

import { SubscriptionsListView } from 'src/sections/subscriptions/view';

// ----------------------------------------------------------------------

const metadata = { title: `Subscriptions | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <title>{metadata.title}</title>

      <SubscriptionsListView />
    </>
  );
}

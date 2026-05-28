import { CONFIG } from 'src/global-config';

import { AnalyticsOverviewView } from 'src/sections/analytics/view';

// ----------------------------------------------------------------------

const metadata = { title: `Analytics | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <title>{metadata.title}</title>

      <AnalyticsOverviewView />
    </>
  );
}

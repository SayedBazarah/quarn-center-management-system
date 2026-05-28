import { CONFIG } from 'src/global-config';

import { ApprovalsView } from 'src/sections/approvals/view';

// ----------------------------------------------------------------------

const metadata = { title: `Approvals | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <title>{metadata.title}</title>

      <ApprovalsView />
    </>
  );
}

import { CONFIG } from 'src/global-config';

import { BranchesListView } from 'src/sections/branches/view';

// ----------------------------------------------------------------------

const metadata = { title: `Branches | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <title>{metadata.title}</title>

      <BranchesListView />
    </>
  );
}

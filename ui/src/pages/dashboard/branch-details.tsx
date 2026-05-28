import { useParams } from 'src/routes/hooks';

import { CONFIG } from 'src/global-config';

import { BranchDetailsView } from 'src/sections/branches/view';

// ----------------------------------------------------------------------

const metadata = { title: `Branch details | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  const { id = '' } = useParams();

  return (
    <>
      <title>{metadata.title}</title>

      <BranchDetailsView id={id} />
    </>
  );
}

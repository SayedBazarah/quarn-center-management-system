import { useParams } from 'src/routes/hooks';

import { CONFIG } from 'src/global-config';

import { StudentDetailsView } from 'src/sections/students/view';

// ----------------------------------------------------------------------

const metadata = { title: `Student details | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  const { id = '' } = useParams();

  return (
    <>
      <title>{metadata.title}</title>

      <StudentDetailsView id={id} />
    </>
  );
}

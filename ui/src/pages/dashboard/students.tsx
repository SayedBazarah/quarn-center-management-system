import { CONFIG } from 'src/global-config';

import { StudentsListView } from 'src/sections/students/view';

// ----------------------------------------------------------------------

const metadata = { title: `Students | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <title>{metadata.title}</title>

      <StudentsListView />
    </>
  );
}

import { CONFIG } from 'src/global-config';

import { CoursesListView } from 'src/sections/courses/view';

// ----------------------------------------------------------------------

const metadata = { title: `Courses | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  return (
    <>
      <title>{metadata.title}</title>

      <CoursesListView />
    </>
  );
}

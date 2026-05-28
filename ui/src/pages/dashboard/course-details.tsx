import { useParams } from 'src/routes/hooks';

import { CONFIG } from 'src/global-config';

import { CourseDetailsView } from 'src/sections/courses/view';

// ----------------------------------------------------------------------

const metadata = { title: `Course details | Dashboard - ${CONFIG.appName}` };

export default function Page() {
  const { id = '' } = useParams();

  return (
    <>
      <title>{metadata.title}</title>

      <CourseDetailsView id={id} />
    </>
  );
}

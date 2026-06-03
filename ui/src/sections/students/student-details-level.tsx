import type { IStudentItem } from 'src/types/student';

import { StudentDetailsCourses } from './student-details-courses';

// ----------------------------------------------------------------------

// Levels are just courses flagged `isLevel`. The Level tab is the same
// enrollment UI as the Courses tab, scoped to level-courses.
type Props = { student: IStudentItem };

export function StudentDetailsLevel({ student }: Props) {
  return <StudentDetailsCourses student={student} isLevel />;
}

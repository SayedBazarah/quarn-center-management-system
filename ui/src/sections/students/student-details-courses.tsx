import type { IStudentItem } from 'src/types/student';

import { useEffect } from 'react';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';

import { useStudentFormOptions } from 'src/actions/student';
import { useGetEnrollmentsByStudent } from 'src/actions/enrollment';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

import { usePermissions } from 'src/auth/hooks';

import { StudentEnrollDialog } from './student-enroll-dialog';
import { StudentEnrollmentCard } from './student-enrollment-card';

// ----------------------------------------------------------------------

type Props = { student: IStudentItem };

export function StudentDetailsCourses({ student }: Props) {
  const enrollDialog = useBoolean();

  const { enrollments, loading, error, refetch } = useGetEnrollmentsByStudent(student.id);
  const { admins, teachers } = useStudentFormOptions(true);
  const { has } = usePermissions();

  // Teachers can't enroll anymore — only those with CREATE.ENROLLMENT (Admin/
  // Owner enroll directly; Supervisor's enrollments are queued for approval).
  const canEnroll = has('CREATE.ENROLLMENT');

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const openCourseIds = enrollments
    .filter((e) => (e.status === 'ACTIVE' || e.status === 'PENDING') && e.courseId?._id)
    .map((e) => e.courseId!._id);

  // A student can only have one open enrollment at a time — the current one must
  // be finished (completed/dropped) or resolved before enrolling in a new course.
  // A student must also be accepted (active) before they can be enrolled at all.
  const hasOpenEnrollment = enrollments.some(
    (e) => e.status === 'ACTIVE' || e.status === 'PENDING'
  );
  const studentActive = student.status === 'ACTIVE';
  const enrollDisabledReason = !studentActive
    ? 'This student must be accepted (active) before they can be enrolled in a course.'
    : hasOpenEnrollment
      ? 'Finish the current enrollment (mark it completed or dropped) before enrolling in a new course.'
      : '';

  // Only staff who work in the student's branch can be assigned (staff may
  // belong to several branches). With no branch resolved, fall back to all.
  const studentBranchId = student.branchId?._id;
  const inStudentBranch = (option: (typeof admins)[number]) =>
    !studentBranchId || (option.branchIds?.includes(studentBranchId) ?? false);
  const branchAdmins = admins.filter(inStudentBranch);
  const branchTeachers = teachers.filter(inStudentBranch);

  return (
    <>
      {canEnroll && (
        <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Tooltip arrow title={enrollDisabledReason}>
            <Box component="span" sx={{ display: 'inline-flex' }}>
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={enrollDialog.onTrue}
                disabled={!!enrollDisabledReason}
              >
                Enroll to course
              </Button>
            </Box>
          </Tooltip>
        </Box>
      )}

      {loading ? (
        <LoadingScreen />
      ) : enrollments.length === 0 ? (
        <Card>
          <EmptyContent
            title="Not enrolled in any course"
            description="Use “Enroll to course” to enroll this student. Each enrollment has its own admin, teacher and notes."
            sx={{ py: 8 }}
          />
        </Card>
      ) : (
        <Stack spacing={3}>
          {enrollments.map((enrollment) => (
            <StudentEnrollmentCard
              key={enrollment.id}
              enrollment={enrollment}
              admins={branchAdmins}
              teachers={branchTeachers}
              onChanged={refetch}
            />
          ))}
        </Stack>
      )}

      <StudentEnrollDialog
        open={enrollDialog.value}
        onClose={enrollDialog.onFalse}
        studentId={student.id}
        excludeCourseIds={openCourseIds}
        admins={branchAdmins}
        teachers={branchTeachers}
        onSuccess={() => {
          enrollDialog.onFalse();
          refetch();
        }}
      />
    </>
  );
}

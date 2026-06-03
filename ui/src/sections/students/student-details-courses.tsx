import type { IStudentItem } from 'src/types/student';

import { useEffect } from 'react';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';

import { useTranslate } from 'src/locales';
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

// `isLevel` flips this tab between the two flavors of enrollment: regular courses
// (false) and complete "levels" (true). Both share the enrollment model/UI —
// only the course's `isLevel` flag and the labels differ.
type Props = { student: IStudentItem; isLevel?: boolean };

export function StudentDetailsCourses({ student, isLevel = false }: Props) {
  const { t } = useTranslate('students');
  const enrollDialog = useBoolean();

  const { enrollments, loading, error, refetch } = useGetEnrollmentsByStudent(student.id);
  const { admins, teachers } = useStudentFormOptions(true);
  const { has } = usePermissions();

  // Teachers can't enroll anymore — only those with CREATE.ENROLLMENT (Admin/
  // Owner enroll directly; Supervisor's enrollments are queued for approval).
  const canEnroll = has('CREATE.ENROLLMENT');

  // Translation key prefix — the Level tab reuses parallel `details.level.*` keys.
  const tk = (key: string) => t(`${isLevel ? 'details.level' : 'details.courses'}.${key}`);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  // Only this flavor (level vs course) of the student's enrollments.
  const typedEnrollments = enrollments.filter((e) => !!e.courseId?.isLevel === isLevel);

  const openCourseIds = typedEnrollments
    .filter((e) => (e.status === 'ACTIVE' || e.status === 'PENDING') && e.courseId?._id)
    .map((e) => e.courseId!._id);

  // One open enrollment per type — the current one (of this flavor) must be
  // finished (completed/dropped) or resolved before enrolling in a new one.
  // A student must also be accepted (active) before they can be enrolled at all.
  const hasOpenEnrollment = typedEnrollments.some(
    (e) => e.status === 'ACTIVE' || e.status === 'PENDING'
  );
  const studentActive = student.status === 'ACTIVE';
  const enrollDisabledReason = !studentActive
    ? tk('blockedNotActive')
    : hasOpenEnrollment
      ? tk('blockedFinishFirst')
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
                {tk('enroll')}
              </Button>
            </Box>
          </Tooltip>
        </Box>
      )}

      {loading ? (
        <LoadingScreen />
      ) : typedEnrollments.length === 0 ? (
        <Card>
          <EmptyContent
            title={tk('emptyTitle')}
            description={tk('emptySubtitle')}
            sx={{ py: 8 }}
          />
        </Card>
      ) : (
        <Stack spacing={3}>
          {typedEnrollments.map((enrollment) => (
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
        isLevel={isLevel}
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

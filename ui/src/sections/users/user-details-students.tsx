import type { IUserItem } from 'src/types/user';
import type { LabelColor } from 'src/components/label';
import type { IEnrollmentItem, EnrollmentStatus } from 'src/types/enrollment';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import Avatar from '@mui/material/Avatar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useGetEnrollmentsByStaff } from 'src/actions/enrollment';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

// ----------------------------------------------------------------------

type Props = { user: IUserItem };

function statusColor(status: EnrollmentStatus): LabelColor {
  return status === 'ACTIVE' ? 'success' : status === 'COMPLETED' ? 'info' : 'error';
}

function roleFor(enrollment: IEnrollmentItem, userId: string): string {
  const asAdmin = enrollment.adminId?._id === userId;
  const asTeacher = enrollment.teacherId?._id === userId;
  if (asAdmin && asTeacher) return 'Admin & Teacher';
  if (asAdmin) return 'Admin';
  if (asTeacher) return 'Teacher';
  return '—';
}

export function UserDetailsStudents({ user }: Props) {
  const { enrollments, loading } = useGetEnrollmentsByStaff(user.id);

  if (loading) {
    return <LoadingScreen />;
  }

  if (enrollments.length === 0) {
    return (
      <Card>
        <EmptyContent
          title="No students"
          description="This staff member isn’t assigned to any course enrollments yet."
          sx={{ py: 8 }}
        />
      </Card>
    );
  }

  return (
    <Card>
      <Scrollbar>
        <Table sx={{ minWidth: 720 }}>
          <TableHead>
            <TableRow>
              <TableCell>Student</TableCell>
              <TableCell>Course</TableCell>
              <TableCell>Assigned as</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {enrollments.map((enrollment) => {
              const student =
                typeof enrollment.studentId === 'object' ? enrollment.studentId : null;
              return (
                <TableRow key={enrollment.id} hover>
                  <TableCell>
                    <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                      <Avatar alt={student?.name}>
                        {(student?.name ?? '?').charAt(0).toUpperCase()}
                      </Avatar>
                      <Box>
                        {student ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.student.details(student._id)}
                            color="inherit"
                            variant="body2"
                          >
                            {student.name}
                          </Link>
                        ) : (
                          <Box component="span" sx={{ typography: 'body2' }}>
                            Unknown student
                          </Box>
                        )}
                        <Box component="div" sx={{ color: 'text.disabled', typography: 'caption' }}>
                          {student?.phone}
                        </Box>
                      </Box>
                    </Box>
                  </TableCell>

                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {enrollment.courseId?.name ?? '—'}
                  </TableCell>

                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{roleFor(enrollment, user.id)}</TableCell>

                  <TableCell>
                    <Label variant="soft" color={statusColor(enrollment.status)}>
                      {enrollment.status}
                    </Label>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Scrollbar>
    </Card>
  );
}

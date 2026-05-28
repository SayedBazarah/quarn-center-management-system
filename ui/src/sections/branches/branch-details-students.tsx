import type { IBranchItem } from 'src/types/branch';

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

import { useGetStudentsByBranch } from 'src/actions/branch';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';

import { getStatusColor, useStudentStatus } from '../students/utils';

// ----------------------------------------------------------------------

type Props = { branch: IBranchItem };

export function BranchDetailsStudents({ branch }: Props) {
  const { students, loading } = useGetStudentsByBranch(branch.id);
  const { getLabel } = useStudentStatus();

  if (loading) {
    return <LoadingScreen />;
  }

  if (students.length === 0) {
    return (
      <Card>
        <EmptyContent
          title="No students"
          description="No students are assigned to this branch yet."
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
              <TableCell>Shift</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {students.map((student) => (
              <TableRow key={student.id} hover>
                <TableCell>
                  <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                    <Avatar alt={student.name} src={student.avatar}>
                      {student.name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box>
                      <Link
                        component={RouterLink}
                        href={paths.dashboard.student.details(student.id)}
                        color="inherit"
                        variant="body2"
                      >
                        {student.name}
                      </Link>
                      <Box component="div" sx={{ color: 'text.disabled', typography: 'caption' }}>
                        {student.phone}
                      </Box>
                    </Box>
                  </Box>
                </TableCell>

                <TableCell sx={{ whiteSpace: 'nowrap' }}>{student.shiftId?.name ?? '—'}</TableCell>

                <TableCell>
                  <Label variant="soft" color={getStatusColor(student.status)}>
                    {getLabel(student.status)}
                  </Label>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Scrollbar>
    </Card>
  );
}

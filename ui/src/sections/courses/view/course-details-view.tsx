import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { useUrlTab } from 'src/routes/hooks';

import { useGetCourse } from 'src/actions/course';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { LoadingScreen } from 'src/components/loading-screen';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { fPrice, fDuration } from '../utils';
import { CourseFormDialog } from '../course-form-dialog';
import { CourseDetailsInfo } from '../course-details-info';
import { CourseDetailsStudents } from '../course-details-students';

// ----------------------------------------------------------------------

const TABS = [
  { value: 'info', label: 'Info', icon: <Iconify icon="solar:notebook-bold-duotone" /> },
  { value: 'students', label: 'Students', icon: <Iconify icon="solar:users-group-rounded-bold" /> },
];

type Props = { id: string };

export function CourseDetailsView({ id }: Props) {
  const tabs = useUrlTab('info');
  const editDialog = useBoolean();

  const { course, loading, error, refetch } = useGetCourse(id);

  if (loading) {
    return <LoadingScreen />;
  }

  if (error || !course) {
    return (
      <DashboardContent>
        <CustomBreadcrumbs
          heading="Course"
          backHref={paths.dashboard.course.root}
          links={[
            { name: 'Dashboard', href: paths.dashboard.root },
            { name: 'Courses', href: paths.dashboard.course.root },
            { name: 'Not found' },
          ]}
          sx={{ mb: { xs: 3, md: 5 } }}
        />
        <EmptyContent
          title="Course not found"
          description={error ?? 'This course may have been deleted.'}
          sx={{ py: 10 }}
        />
      </DashboardContent>
    );
  }

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={course.name}
        backHref={paths.dashboard.course.root}
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Courses', href: paths.dashboard.course.root },
          { name: course.name },
        ]}
        action={
          <Button
            onClick={editDialog.onTrue}
            variant="contained"
            startIcon={<Iconify icon="solar:pen-bold" />}
          >
            Edit course
          </Button>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Card sx={{ mb: 3, p: 3 }}>
        <Box sx={{ gap: 2, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
          <Avatar
            variant="rounded"
            sx={{ width: 64, height: 64, bgcolor: 'primary.lighter', color: 'primary.main' }}
          >
            <Iconify icon="solar:notebook-bold-duotone" width={32} />
          </Avatar>

          <Stack sx={{ flex: '1 1 auto' }}>
            <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="h5">{course.name}</Typography>
              <Label variant="soft" color={course.isActive ? 'success' : 'default'}>
                {course.isActive ? 'Active' : 'Inactive'}
              </Label>
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {fDuration(course.duration, course.durationUnit)} · {fPrice(course.price)}
            </Typography>
          </Stack>
        </Box>
      </Card>

      <Tabs value={tabs.value} onChange={tabs.onChange} sx={{ mb: 3 }}>
        {TABS.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} icon={tab.icon} iconPosition="start" />
        ))}
      </Tabs>

      {tabs.value === 'info' && <CourseDetailsInfo course={course} />}
      {tabs.value === 'students' && <CourseDetailsStudents course={course} />}

      <CourseFormDialog
        open={editDialog.value}
        onClose={editDialog.onFalse}
        currentCourse={course}
        onSuccess={() => {
          editDialog.onFalse();
          refetch();
        }}
      />
    </DashboardContent>
  );
}

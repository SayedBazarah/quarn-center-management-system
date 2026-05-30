import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';
import { Outlet, Navigate } from 'react-router';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/global-config';
import { DashboardLayout } from 'src/layouts/dashboard';

import { LoadingScreen } from 'src/components/loading-screen';

import { AuthGuard } from 'src/auth/guard';
import { usePermissions } from 'src/auth/hooks';

import { usePathname } from '../hooks';

// ----------------------------------------------------------------------

const AnalyticsPage = lazy(() => import('src/pages/dashboard/analytics'));
const ApprovalsPage = lazy(() => import('src/pages/dashboard/approvals'));
const StudentsPage = lazy(() => import('src/pages/dashboard/students'));
const SubscriptionsPage = lazy(() => import('src/pages/dashboard/subscriptions'));
const StudentDetailsPage = lazy(() => import('src/pages/dashboard/student-details'));
const UsersPage = lazy(() => import('src/pages/dashboard/users'));
const UserDetailsPage = lazy(() => import('src/pages/dashboard/user-details'));
const BranchesPage = lazy(() => import('src/pages/dashboard/branches'));
const BranchDetailsPage = lazy(() => import('src/pages/dashboard/branch-details'));
const CoursesPage = lazy(() => import('src/pages/dashboard/courses'));
const CourseDetailsPage = lazy(() => import('src/pages/dashboard/course-details'));
const LevelsPage = lazy(() => import('src/pages/dashboard/levels'));
const LevelDetailsPage = lazy(() => import('src/pages/dashboard/level-details'));
const AccountPage = lazy(() => import('src/pages/dashboard/account'));
const ChangePasswordPage = lazy(() => import('src/pages/dashboard/change-password'));
const ReportsStaffPage = lazy(() => import('src/pages/dashboard/reports-staff'));
const ReportsFinancePage = lazy(() => import('src/pages/dashboard/reports-finance'));
const ReportsStudentsPage = lazy(() => import('src/pages/dashboard/reports-students'));
const ReportsBranchesPage = lazy(() => import('src/pages/dashboard/reports-branches'));

// ----------------------------------------------------------------------

function SuspenseOutlet() {
  const pathname = usePathname();
  return (
    <Suspense key={pathname} fallback={<LoadingScreen />}>
      <Outlet />
    </Suspense>
  );
}

/**
 * Keeps front-desk roles (Supervisor / Teacher) out of pages they shouldn't
 * reach by typing the URL directly — they're redirected to the Students page.
 * The nav already hides these items; this enforces it at the route level.
 */
function FrontDeskRedirect({ children }: { children: React.ReactNode }) {
  const { frontDeskOnly } = usePermissions();
  if (frontDeskOnly) return <Navigate to={paths.dashboard.students} replace />;
  return <>{children}</>;
}

const dashboardLayout = () => (
  <DashboardLayout>
    <SuspenseOutlet />
  </DashboardLayout>
);

export const dashboardRoutes: RouteObject[] = [
  {
    path: 'dashboard',
    element: CONFIG.auth.skip ? dashboardLayout() : <AuthGuard>{dashboardLayout()}</AuthGuard>,
    children: [
      {
        index: true,
        element: (
          <FrontDeskRedirect>
            <AnalyticsPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'approvals',
        element: (
          <FrontDeskRedirect>
            <ApprovalsPage />
          </FrontDeskRedirect>
        ),
      },
      { path: 'students', element: <StudentsPage /> },
      { path: 'students/:id', element: <StudentDetailsPage /> },
      {
        path: 'subscriptions',
        element: (
          <FrontDeskRedirect>
            <SubscriptionsPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'users',
        element: (
          <FrontDeskRedirect>
            <UsersPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'users/:id',
        element: (
          <FrontDeskRedirect>
            <UserDetailsPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'branches',
        element: (
          <FrontDeskRedirect>
            <BranchesPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'branches/:id',
        element: (
          <FrontDeskRedirect>
            <BranchDetailsPage />
          </FrontDeskRedirect>
        ),
      },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'courses/:id', element: <CourseDetailsPage /> },
      {
        path: 'levels',
        element: (
          <FrontDeskRedirect>
            <LevelsPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'levels/:id',
        element: (
          <FrontDeskRedirect>
            <LevelDetailsPage />
          </FrontDeskRedirect>
        ),
      },
      // Account pages — open to every authenticated user (no FrontDeskRedirect).
      { path: 'account', element: <AccountPage /> },
      { path: 'account/change-password', element: <ChangePasswordPage /> },
      // Reports — three separate pages, all gated behind FrontDeskRedirect
      // (Supervisor/Teacher are kept out of admin/accountant pages).
      {
        path: 'reports/students',
        element: (
          <FrontDeskRedirect>
            <ReportsStudentsPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'reports/branches',
        element: (
          <FrontDeskRedirect>
            <ReportsBranchesPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'reports/staff',
        element: (
          <FrontDeskRedirect>
            <ReportsStaffPage />
          </FrontDeskRedirect>
        ),
      },
      {
        path: 'reports/finance',
        element: (
          <FrontDeskRedirect>
            <ReportsFinancePage />
          </FrontDeskRedirect>
        ),
      },
    ],
  },
];

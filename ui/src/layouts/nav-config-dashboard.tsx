import type { NavSectionProps } from 'src/components/nav-section';

import { useMemo } from 'react';

import { paths } from 'src/routes/paths';

import { useTranslate } from 'src/locales';
import { CONFIG } from 'src/global-config';

import { Label } from 'src/components/label';
import { SvgColor } from 'src/components/svg-color';

import { usePermissions } from 'src/auth/hooks';

// ----------------------------------------------------------------------

const icon = (name: string) => (
  <SvgColor src={`${CONFIG.assetsDir}/assets/icons/navbar/${name}.svg`} />
);

const ICONS = {
  job: icon('ic-job'),
  blog: icon('ic-blog'),
  chat: icon('ic-chat'),
  mail: icon('ic-mail'),
  user: icon('ic-user'),
  file: icon('ic-file'),
  lock: icon('ic-lock'),
  tour: icon('ic-tour'),
  order: icon('ic-order'),
  label: icon('ic-label'),
  blank: icon('ic-blank'),
  kanban: icon('ic-kanban'),
  folder: icon('ic-folder'),
  course: icon('ic-course'),
  params: icon('ic-params'),
  banking: icon('ic-banking'),
  booking: icon('ic-booking'),
  invoice: icon('ic-invoice'),
  product: icon('ic-product'),
  calendar: icon('ic-calendar'),
  disabled: icon('ic-disabled'),
  external: icon('ic-external'),
  subpaths: icon('ic-subpaths'),
  menuItem: icon('ic-menu-item'),
  ecommerce: icon('ic-ecommerce'),
  analytics: icon('ic-analytics'),
  dashboard: icon('ic-dashboard'),
};

// ----------------------------------------------------------------------

export const navData: NavSectionProps['data'] = [
  /**
   * Overview
   */
  {
    subheader: 'Overview',
    items: [
      {
        title: 'Analytics',
        path: paths.dashboard.analytics,
        icon: ICONS.analytics,
        info: <Label>v{CONFIG.appVersion}</Label>,
      },
    ],
  },
  /**
   * Management
   */
  {
    subheader: 'Management',
    items: [
      { title: 'Students', path: paths.dashboard.students, icon: ICONS.user },
      { title: 'Users', path: paths.dashboard.users, icon: ICONS.lock },
      { title: 'Branches', path: paths.dashboard.branches, icon: ICONS.banking },
      { title: 'Courses', path: paths.dashboard.courses, icon: ICONS.course },
    ],
  },
];

/**
 * Permission-aware nav: each management item is gated by its READ permission,
 * the "Approvals" item by ACCEPT.STUDENT / ACCEPT.ENROLLMENT, and front-desk
 * roles (Supervisor / Teacher) are limited to Students & Courses only. Used by
 * the dashboard layout so the sidebar reflects what the user can actually do.
 */
export function useNavData(): NavSectionProps['data'] {
  const { has, hasAny, frontDeskOnly } = usePermissions();
  const { t } = useTranslate(['nav', 'reports']);
  const canApprove = hasAny('ACCEPT.STUDENT', 'ACCEPT.ENROLLMENT');
  const canReadStudent = has('READ.STUDENT');
  const canReadUser = has('READ.USER');
  const canReadBranch = has('READ.BRANCH');
  const canReadCourse = has('READ.COURSE');
  const canReadPayment = has('READ.PAYMENT');
  const canReadReports = has('READ.REPORTS');
  // The financial report is restricted to Owner + Accountant.
  const canReadFinance = has('READ.FINANCE');

  return useMemo(() => {
    const students = { title: t('items.students'), path: paths.dashboard.students, icon: ICONS.user };
    const courses = { title: t('items.courses'), path: paths.dashboard.courses, icon: ICONS.course };

    // Supervisors & Teachers see only the Students and Courses pages.
    if (frontDeskOnly) {
      return [{ subheader: t('subheaders.management'), items: [students, courses] }];
    }

    const overviewSection = {
      subheader: t('subheaders.overview'),
      items: [
        {
          title: t('items.analytics'),
          path: paths.dashboard.analytics,
          icon: ICONS.analytics,
          info: <Label>v{CONFIG.appVersion}</Label>,
        },
      ],
    };

    const managementSection = {
      subheader: t('subheaders.management'),
      items: [
        ...(canReadStudent ? [students] : []),
        ...(canApprove
          ? [{ title: t('items.approvals'), path: paths.dashboard.approvals, icon: ICONS.order }]
          : []),
        ...(canReadUser
          ? [{ title: t('items.users'), path: paths.dashboard.users, icon: ICONS.lock }]
          : []),
        ...(canReadBranch
          ? [{ title: t('items.branches'), path: paths.dashboard.branches, icon: ICONS.banking }]
          : []),
        ...(canReadCourse ? [courses] : []),
        ...(canReadPayment
          ? [{ title: t('items.subscriptions'), path: paths.dashboard.subscriptions, icon: ICONS.invoice }]
          : []),
      ],
    };

    // Finance is gated separately (Owner + Accountant); the rest share READ.REPORTS.
    const reportItems = [
      ...(canReadReports
        ? [
            {
              title: t('reports:students.title'),
              path: paths.dashboard.reports.students,
              icon: ICONS.analytics,
            },
            {
              title: t('reports:branches.title'),
              path: paths.dashboard.reports.branches,
              icon: ICONS.banking,
            },
            {
              title: t('reports:staff.title'),
              path: paths.dashboard.reports.staff,
              icon: ICONS.user,
            },
          ]
        : []),
      ...(canReadFinance
        ? [
            {
              title: t('reports:finance.title'),
              path: paths.dashboard.reports.finance,
              icon: ICONS.banking,
            },
          ]
        : []),
    ];

    // Reports sit above Management (below the Overview/analytics landing).
    const reportsSection = reportItems.length
      ? [{ subheader: t('reports:groupTitle'), items: reportItems }]
      : [];

    return [overviewSection, ...reportsSection, managementSection];
  }, [
    t,
    frontDeskOnly,
    canApprove,
    canReadStudent,
    canReadUser,
    canReadBranch,
    canReadCourse,
    canReadPayment,
    canReadReports,
    canReadFinance,
  ]);
}

import { PermissionCode } from '../../shared/permissions';

export interface DefaultRole {
  name: string;
  description: string;
  isSuperAdmin?: boolean;
  /** Permission codes; ignored when `isSuperAdmin` is true (gets everything). */
  permissions: PermissionCode[];
}

/**
 * Default roles seeded on first run. Only `permissions` for non-owner roles are
 * applied on INSERT — once a role exists, admins can edit its permissions freely
 * and the seeder won't clobber them. The Owner role is always kept in sync.
 */
export const DEFAULT_ROLES: DefaultRole[] = [
  {
    name: 'Owner',
    description: 'Full system access (super admin).',
    isSuperAdmin: true,
    permissions: [],
  },
  {
    name: 'Admin',
    description: 'Branch administration: manage staff, students, courses and shifts.',
    permissions: [
      'CREATE.USER',
      'READ.USER',
      'UPDATE.USER',
      'READ.ROLE',
      'CREATE.BRANCH',
      'READ.BRANCH',
      'UPDATE.BRANCH',
      'CREATE.SHIFT',
      'READ.SHIFT',
      'UPDATE.SHIFT',
      'DELETE.SHIFT',
      'CREATE.COURSE',
      'READ.COURSE',
      'UPDATE.COURSE',
      'DELETE.COURSE',
      'CREATE.STUDENT',
      'READ.STUDENT',
      'UPDATE.STUDENT',
      'DELETE.STUDENT',
      'ACCEPT.STUDENT',
      'REVIEW.STUDENT',
      'FIRE.STUDENT',
      'REACTIVATE.STUDENT',
      'CREATE.ENROLLMENT',
      'READ.ENROLLMENT',
      'UPDATE.ENROLLMENT',
      'DELETE.ENROLLMENT',
      'ACCEPT.ENROLLMENT',
      'MARK.ATTENDANCE',
      'READ.REPORTS',
    ],
  },
  {
    name: 'Supervisor',
    description:
      'Front-desk data entry: register students and enroll them. Their new students and enrollments wait for an Admin/Owner to approve.',
    permissions: [
      'READ.USER',
      'READ.BRANCH',
      'READ.SHIFT',
      'READ.COURSE',
      'CREATE.STUDENT',
      'READ.STUDENT',
      // Resubmit (re-review) a student they registered who was rejected — they
      // can re-open their own, but cannot accept/reject (no ACCEPT.STUDENT).
      'REVIEW.STUDENT',
      'READ.ENROLLMENT',
      // Branch-scoped + approval-gated in EnrollmentsService: a Supervisor's
      // enrollments and admin/teacher changes are staged until an approver acts.
      'CREATE.ENROLLMENT',
      'UPDATE.ENROLLMENT',
      'MARK.ATTENDANCE',
      'READ.REPORTS',
    ],
  },
  {
    name: 'Teacher',
    description:
      'Read access to assigned students and courses; may register and edit students and enroll them in courses (with approval) and add notes to enrollments.',
    permissions: [
      'READ.BRANCH',
      'READ.SHIFT',
      'READ.COURSE',
      // Needed so the enroll dialog can populate the admin/teacher assignment
      // dropdowns (staff come from /api/users).
      'READ.USER',
      'READ.STUDENT',
      // Branch-scoped + approval-gated in StudentsService: a Teacher's new
      // students stay PENDING and their edits stage as student.pendingChange
      // until an Admin/Owner approves.
      'CREATE.STUDENT',
      'UPDATE.STUDENT',
      // READ.ENROLLMENT gates adding notes; CREATE.ENROLLMENT lets a teacher
      // register a student in a course/level — the enrollment is created PENDING
      // and awaits an Admin/Owner approval (same flow as a Supervisor).
      'READ.ENROLLMENT',
      'CREATE.ENROLLMENT',
      // The whole point of the Calendar tab — teacher marks per-day absences
      // for students they actively teach.
      'MARK.ATTENDANCE',
      // The role-aware Reports page (teacher sees their own late/absent totals).
      'READ.REPORTS',
    ],
  },
  {
    name: 'Accountant',
    description: 'Collect fees, manage subscriptions and scholarships.',
    permissions: [
      'READ.BRANCH',
      'READ.SHIFT',
      'READ.STUDENT',
      'READ.PAYMENT',
      'COLLECT.REGISTRATION',
      'COLLECT.SUBSCRIPTION',
      'GRANT.SCHOLARSHIP',
      'READ.REPORTS',
      'READ.FINANCE',
    ],
  },
];

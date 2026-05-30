/**
 * Canonical permission catalog. Codes follow `VERB.RESOURCE`.
 *
 * This list is the source of truth seeded into the `permissions` collection on
 * startup (see core/seed). Pass-2 resources (enrollments, payments, reports)
 * are intentionally seeded now so the catalog is stable and the Owner role
 * picks them up without a re-seed when those modules land.
 */

export interface PermissionDef {
  code: string;
  /** Human-readable label (shown in role-management UIs). */
  name: string;
  /** Grouping for display, e.g. "Students". */
  group: string;
}

export const PERMISSIONS = [
  // Users (system staff: Owner / Admin / Supervisor / Teacher / Accountant)
  { code: 'CREATE.USER', name: 'Create user', group: 'Users' },
  { code: 'READ.USER', name: 'View users', group: 'Users' },
  { code: 'UPDATE.USER', name: 'Update user', group: 'Users' },
  { code: 'DELETE.USER', name: 'Delete user', group: 'Users' },

  // Roles & permissions
  { code: 'CREATE.ROLE', name: 'Create role', group: 'Roles' },
  { code: 'READ.ROLE', name: 'View roles', group: 'Roles' },
  { code: 'UPDATE.ROLE', name: 'Update role', group: 'Roles' },
  { code: 'DELETE.ROLE', name: 'Delete role', group: 'Roles' },

  // Branches
  { code: 'CREATE.BRANCH', name: 'Create branch', group: 'Branches' },
  { code: 'READ.BRANCH', name: 'View branches', group: 'Branches' },
  { code: 'UPDATE.BRANCH', name: 'Update branch', group: 'Branches' },
  { code: 'DELETE.BRANCH', name: 'Delete branch', group: 'Branches' },

  // Shifts (belong to a branch; carry registration + subscription fees)
  { code: 'CREATE.SHIFT', name: 'Create shift', group: 'Shifts' },
  { code: 'READ.SHIFT', name: 'View shifts', group: 'Shifts' },
  { code: 'UPDATE.SHIFT', name: 'Update shift', group: 'Shifts' },
  { code: 'DELETE.SHIFT', name: 'Delete shift', group: 'Shifts' },

  // Courses
  { code: 'CREATE.COURSE', name: 'Create course', group: 'Courses' },
  { code: 'READ.COURSE', name: 'View courses', group: 'Courses' },
  { code: 'UPDATE.COURSE', name: 'Update course', group: 'Courses' },
  { code: 'DELETE.COURSE', name: 'Delete course', group: 'Courses' },

  // Students
  { code: 'CREATE.STUDENT', name: 'Create student', group: 'Students' },
  { code: 'READ.STUDENT', name: 'View students', group: 'Students' },
  { code: 'UPDATE.STUDENT', name: 'Update student', group: 'Students' },
  { code: 'DELETE.STUDENT', name: 'Delete student', group: 'Students' },
  { code: 'ACCEPT.STUDENT', name: 'Accept/reject student', group: 'Students' },
  { code: 'REVIEW.STUDENT', name: 'Re-review student', group: 'Students' },
  { code: 'FIRE.STUDENT', name: 'Fire student', group: 'Students' },
  { code: 'REACTIVATE.STUDENT', name: 'Reactivate student', group: 'Students' },

  // Enrollments (pass 2)
  { code: 'CREATE.ENROLLMENT', name: 'Create enrollment', group: 'Enrollments' },
  { code: 'READ.ENROLLMENT', name: 'View enrollments', group: 'Enrollments' },
  { code: 'UPDATE.ENROLLMENT', name: 'Update enrollment', group: 'Enrollments' },
  { code: 'DELETE.ENROLLMENT', name: 'Delete enrollment', group: 'Enrollments' },
  { code: 'ACCEPT.ENROLLMENT', name: 'Accept/reject enrollment', group: 'Enrollments' },

  // Levels (a named group of students; each student paired with a teacher).
  // Managing a level's roster (register/move/remove students) uses UPDATE.LEVEL.
  { code: 'CREATE.LEVEL', name: 'Create level', group: 'Levels' },
  { code: 'READ.LEVEL', name: 'View levels', group: 'Levels' },
  { code: 'UPDATE.LEVEL', name: 'Update level', group: 'Levels' },
  { code: 'DELETE.LEVEL', name: 'Delete level', group: 'Levels' },

  // Payments & scholarships (pass 2)
  { code: 'READ.PAYMENT', name: 'View payments', group: 'Payments' },
  { code: 'COLLECT.REGISTRATION', name: 'Collect registration fee', group: 'Payments' },
  { code: 'COLLECT.SUBSCRIPTION', name: 'Collect monthly subscription', group: 'Payments' },
  { code: 'GRANT.SCHOLARSHIP', name: 'Grant scholarship', group: 'Payments' },

  // Attendance — teachers/admins mark per-day absences on their students.
  { code: 'MARK.ATTENDANCE', name: 'Mark attendance', group: 'Attendance' },

  // Reports (pass 2)
  { code: 'READ.REPORTS', name: 'View reports', group: 'Reports' },
] as const satisfies readonly PermissionDef[];

export type PermissionCode = (typeof PERMISSIONS)[number]['code'];

export const PERMISSION_CODES: PermissionCode[] = PERMISSIONS.map((p) => p.code);

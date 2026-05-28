import { useAuthContext } from './use-auth-context';

// ----------------------------------------------------------------------
// Permission helpers backed by the authenticated user. `/api/auth/me` returns
// the flat AuthUser shape, so the user object carries `permissions[]`,
// `branchIds[]` and `isSuperAdmin` (the Owner bypasses every permission check).
// ----------------------------------------------------------------------

// Roles limited to the Students & Courses pages only (front-desk / teaching).
const FRONT_DESK_ROLES = ['Supervisor', 'Teacher'];

export function usePermissions() {
  const { user } = useAuthContext();

  const permissions: string[] = user?.permissions ?? [];
  const branchIds: string[] = user?.branchIds ?? [];
  const isSuperAdmin: boolean = !!user?.isSuperAdmin;
  const roleName = (user?.roleName ?? user?.role) as string | undefined;

  /** True if the user holds the permission (the Owner holds everything). */
  const has = (code: string) => isSuperAdmin || permissions.includes(code);
  /** True if the user holds ANY of the listed permissions. */
  const hasAny = (...codes: string[]) =>
    isSuperAdmin || codes.some((code) => permissions.includes(code));

  // Supervisors & Teachers are restricted to the Students and Courses pages.
  const frontDeskOnly = !isSuperAdmin && FRONT_DESK_ROLES.includes(roleName ?? '');

  return {
    has,
    hasAny,
    isSuperAdmin,
    branchIds,
    permissions,
    frontDeskOnly,
    userId: (user?.id ?? null) as string | null,
    roleName,
  };
}

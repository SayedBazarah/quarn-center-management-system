import { SetMetadata } from '@nestjs/common';
import { PermissionCode } from '../../shared/permissions';

export const PERMISSIONS_KEY = 'requiredPermissions';

/**
 * Declares the permission code(s) a route requires. Enforced by
 * `PermissionsGuard`. Multiple codes are AND-ed (caller must hold all of them).
 * Owner / super-admin roles bypass the check.
 *
 * ```ts
 * @RequirePermissions('CREATE.STUDENT')
 * @Post()
 * create() { ... }
 * ```
 */
export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

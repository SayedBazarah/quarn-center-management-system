/**
 * The authenticated principal attached to `request.user` by `JwtAuthGuard`.
 * Built fresh from the DB on every request so role/permission changes take
 * effect immediately (no stale claims baked into the access token).
 */
export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email?: string;
  roleId: string;
  roleName: string;
  isSuperAdmin: boolean;
  permissions: string[];
  branchIds: string[];
  tokenVersion: number;
}

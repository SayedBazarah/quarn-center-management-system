import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { ForbiddenException, UnauthorizedException } from '../errors/app.exception';
import { AuthUser } from '../../shared/types';

/**
 * Enforces `@RequirePermissions(...)`. Runs after `JwtAuthGuard`, so
 * `request.user` is already resolved. Super-admin (Owner) roles bypass.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required || required.length === 0) return true;

    const user = context.switchToHttp().getRequest().user as AuthUser | undefined;
    if (!user) throw new UnauthorizedException('Authentication required');
    if (user.isSuperAdmin) return true;

    const missing = required.filter((p) => !user.permissions.includes(p));
    if (missing.length > 0) {
      throw new ForbiddenException('You do not have permission to perform this action', {
        required,
        missing,
      });
    }
    return true;
  }
}

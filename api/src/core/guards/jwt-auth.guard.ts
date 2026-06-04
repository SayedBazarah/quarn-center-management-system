import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { UnauthorizedException } from '../errors/app.exception';
import { AuthUser } from '../../shared/types';

/**
 * Verifies the Bearer access token, then loads the user (with role +
 * permissions) from the DB and attaches a fully-resolved `AuthUser` to the
 * request. Loading per-request keeps permissions live: a role change applies on
 * the very next call without forcing a re-login.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectModel('User') private readonly userModel: Model<any>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);
    if (!token) throw new UnauthorizedException('Authentication token is missing');

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('jwt.accessToken.secret'),
        issuer: this.configService.get<string>('jwt.issuer'),
        audience: this.configService.get<string>('jwt.audience'),
      });
    } catch (e: any) {
      if (e?.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Token has expired', 'TOKEN_EXPIRED');
      }
      throw new UnauthorizedException('Invalid or malformed token', 'TOKEN_INVALID');
    }

    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type', 'TOKEN_INVALID');
    }

    const user: any = await this.userModel
      .findById(payload.sub)
      .populate({ path: 'roleId', populate: { path: 'permissions', select: 'code' } })
      .lean();

    if (!user) throw new UnauthorizedException('User no longer exists', 'TOKEN_INVALID');
    if (user.isActive === false) {
      throw new UnauthorizedException('Account is disabled', 'ACCOUNT_DISABLED');
    }
    if (user.status === 'PENDING') {
      throw new UnauthorizedException('Account is awaiting approval', 'ACCOUNT_PENDING');
    }
    if ((user.tokenVersion ?? 0) !== payload.tokenVersion) {
      throw new UnauthorizedException('Session is no longer valid', 'TOKEN_INVALID');
    }

    const role = user.roleId as any;
    const authUser: AuthUser = {
      id: String(user._id),
      username: user.username,
      name: user.name,
      email: user.email,
      roleId: role ? String(role._id) : '',
      roleName: role?.name ?? '',
      isSuperAdmin: !!role?.isSuperAdmin,
      permissions: Array.isArray(role?.permissions)
        ? role.permissions.map((p: any) => p.code)
        : [],
      branchIds: Array.isArray(user.branchIds) ? user.branchIds.map(String) : [],
      tokenVersion: user.tokenVersion ?? 0,
    };

    request.user = authUser;
    return true;
  }

  private extractToken(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}

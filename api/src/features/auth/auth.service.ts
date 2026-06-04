import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../../models/user.schema';
import { HashService } from '../../shared/services/hash.service';
import { UnauthorizedException, BadRequestException } from '../../core/errors/app.exception';

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly hashService: HashService,
  ) {}

  async login(username: string, password: string) {
    const user = await this.userModel
      .findOne({ username })
      .select('+password')
      .populate({ path: 'roleId', populate: { path: 'permissions', select: 'code' } });

    if (!user) throw new UnauthorizedException('Invalid username or password', 'INVALID_CREDENTIALS');
    if (!user.isActive) throw new UnauthorizedException('Account is disabled', 'ACCOUNT_DISABLED');
    if (user.status === 'PENDING') {
      throw new UnauthorizedException('Account is awaiting approval', 'ACCOUNT_PENDING');
    }

    const valid = await this.hashService.verify(user.password, password);
    if (!valid) {
      throw new UnauthorizedException('Invalid username or password', 'INVALID_CREDENTIALS');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const tokens = await this.issueTokens(user);
    return { user: this.publicUser(user), tokens };
  }

  async refresh(refreshToken: string): Promise<IssuedTokens> {
    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('jwt.refreshToken.secret'),
        issuer: this.configService.get<string>('jwt.issuer'),
        audience: this.configService.get<string>('jwt.audience'),
      });
    } catch (e: any) {
      if (e?.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Refresh token has expired', 'TOKEN_EXPIRED');
      }
      throw new UnauthorizedException('Invalid refresh token', 'TOKEN_INVALID');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type', 'TOKEN_INVALID');
    }

    const user = await this.userModel.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User no longer exists or is disabled', 'TOKEN_INVALID');
    }
    if ((user.tokenVersion ?? 0) !== payload.tokenVersion) {
      throw new UnauthorizedException('Session is no longer valid', 'TOKEN_INVALID');
    }

    return this.issueTokens(user);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.userModel.findById(userId).select('+password');
    if (!user) throw new UnauthorizedException('User not found');

    const valid = await this.hashService.verify(user.password, currentPassword);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    user.password = await this.hashService.hash(newPassword);
    user.tokenVersion = (user.tokenVersion ?? 1) + 1; // invalidate existing sessions
    await user.save();

    return { message: 'Password changed successfully' };
  }

  async logoutAll(userId: string) {
    await this.userModel.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
    return { message: 'Logged out from all devices' };
  }

  // ---------------------------------------------------------------------------

  async issueTokens(user: User): Promise<IssuedTokens> {
    const issuer = this.configService.get<string>('jwt.issuer');
    const audience = this.configService.get<string>('jwt.audience');
    const accessTtl = this.configService.get<number>('jwt.accessToken.expiresIn')!;
    const refreshTtl = this.configService.get<number>('jwt.refreshToken.expiresIn')!;
    const tokenVersion = user.tokenVersion ?? 1;
    const sub = String(user._id);

    const accessToken = await this.jwtService.signAsync(
      { sub, type: 'access', tokenVersion },
      {
        secret: this.configService.get<string>('jwt.accessToken.secret'),
        expiresIn: accessTtl,
        issuer,
        audience,
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      { sub, type: 'refresh', tokenVersion },
      {
        secret: this.configService.get<string>('jwt.refreshToken.secret'),
        expiresIn: refreshTtl,
        issuer,
        audience,
      },
    );

    const now = Date.now();
    return {
      accessToken,
      refreshToken,
      accessTokenExpiresAt: new Date(now + accessTtl * 1000),
      refreshTokenExpiresAt: new Date(now + refreshTtl * 1000),
    };
  }

  private publicUser(user: any) {
    const role = user.roleId;
    return {
      id: String(user._id),
      name: user.name,
      username: user.username,
      email: user.email,
      role: role
        ? {
            id: String(role._id),
            name: role.name,
            isSuperAdmin: !!role.isSuperAdmin,
            permissions: Array.isArray(role.permissions)
              ? role.permissions.map((p: any) => p.code)
              : [],
          }
        : null,
    };
  }
}

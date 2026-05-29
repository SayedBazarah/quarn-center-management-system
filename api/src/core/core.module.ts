import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { AppExceptionFilter } from './filters/app-exception.filter';
import { RequestIdInterceptor } from './interceptors/request-id.interceptor';
import { AuditLogInterceptor } from './interceptors/audit-log.interceptor';

/**
 * Wires the global cross-cutting concerns:
 *  - JwtAuthGuard (authn) then PermissionsGuard (authz), in that order
 *  - AppExceptionFilter (consistent error envelope)
 *  - RequestIdInterceptor (request correlation)
 *
 * Registered once here via APP_* tokens, so main.ts stays declarative and
 * guards never double-run.
 */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.accessToken.secret'),
        signOptions: { expiresIn: configService.get<number>('jwt.accessToken.expiresIn') },
      }),
    }),
  ],
  providers: [
    JwtAuthGuard,
    PermissionsGuard,
    AppExceptionFilter,
    RequestIdInterceptor,
    AuditLogInterceptor,
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useExisting: PermissionsGuard },
    { provide: APP_FILTER, useExisting: AppExceptionFilter },
    { provide: APP_INTERCEPTOR, useExisting: RequestIdInterceptor },
    { provide: APP_INTERCEPTOR, useExisting: AuditLogInterceptor },
  ],
  exports: [JwtModule, JwtAuthGuard, PermissionsGuard],
})
export class CoreModule {}

import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';

import { validate } from './config/env.config';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import corsConfig from './config/cors.config';
import openapiConfig from './config/openapi.config';

import { SharedModule } from './shared/shared.module';
import { ModelsModule } from './core/models/models.module';
import { CoreModule } from './core/core.module';
import { SeedModule } from './core/seed/seed.module';

import { AuthModule } from './features/auth/auth.module';
import { RolesModule } from './features/roles/roles.module';
import { UsersModule } from './features/users/users.module';
import { BranchesModule } from './features/branches/branches.module';
import { CoursesModule } from './features/courses/courses.module';
import { StudentsModule } from './features/students/students.module';
import { EnrollmentsModule } from './features/enrollments/enrollments.module';
import { PaymentsModule } from './features/payments/payments.module';
import { AttendanceModule } from './features/attendance/attendance.module';
import { ReportsModule } from './features/reports/reports.module';
import { BackupModule } from './features/backup/backup.module';

const uiDistPath = process.env.UI_DIST_PATH;

const staticImports: DynamicModule[] = uiDistPath
  ? [
      ServeStaticModule.forRoot({
        rootPath: uiDistPath,
        exclude: ['/api*', '/docs*'],
      }),
    ]
  : [];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate,
      load: [databaseConfig, jwtConfig, corsConfig, openapiConfig],
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('database.uri'),
      }),
    }),
    SharedModule,
    ModelsModule,
    CoreModule,
    SeedModule,
    AuthModule,
    RolesModule,
    UsersModule,
    BranchesModule,
    CoursesModule,
    StudentsModule,
    EnrollmentsModule,
    PaymentsModule,
    AttendanceModule,
    ReportsModule,
    BackupModule,
    ...staticImports,
  ],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/**
 * JwtModule (global, from CoreModule), the User model (global ModelsModule) and
 * HashService (global SharedModule) are all injected without re-importing here.
 */
@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}

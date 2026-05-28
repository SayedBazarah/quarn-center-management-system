import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from '../../app.module';
import { SeedService } from './seed.service';

/**
 * Standalone seed runner: `npm run seed`. Creating the app context already
 * triggers `SeedService.onModuleInit`; we call `run()` again (idempotent) to be
 * explicit, then exit.
 */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'error', 'warn'] });
  try {
    await app.get(SeedService).run();
    Logger.log('✅ Seed complete', 'Seed');
  } catch (err) {
    Logger.error('❌ Seed failed', (err as Error).stack, 'Seed');
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();

import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from '../../app.module';
import { SeedService } from './seed.service';
import { DemoSeedService } from './demo-seed.service';

/**
 * Standalone demo-data runner: `npm run seed:demo`. Ensures the core seed
 * (permissions/roles/owner) has run, then populates branches, shifts, courses,
 * staff and students. Idempotent — safe to re-run.
 */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'error', 'warn'],
  });
  try {
    await app.get(SeedService).run();
    await app.get(DemoSeedService).run();
    Logger.log('✅ Demo seed complete', 'DemoSeed');
  } catch (err) {
    Logger.error('❌ Demo seed failed', (err as Error).stack, 'DemoSeed');
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();

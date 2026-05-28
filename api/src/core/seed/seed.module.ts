import { Module } from '@nestjs/common';
import { SeedService } from './seed.service';
import { DemoSeedService } from './demo-seed.service';

/**
 * Runs the idempotent bootstrap seeder on startup. Models come from the global
 * ModelsModule and HashService from the global SharedModule. `DemoSeedService`
 * is also provided here for the `seed:demo` CLI (and optional SEED_DEMO startup).
 */
@Module({
  providers: [SeedService, DemoSeedService],
  exports: [SeedService, DemoSeedService],
})
export class SeedModule {}

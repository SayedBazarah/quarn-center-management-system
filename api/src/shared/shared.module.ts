import { Global, Module } from '@nestjs/common';
import { HashService } from './services/hash.service';

/** Cross-cutting providers available everywhere without re-importing. */
@Global()
@Module({
  providers: [HashService],
  exports: [HashService],
})
export class SharedModule {}

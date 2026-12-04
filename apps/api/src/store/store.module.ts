import { Global, Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock.js';
import { CaseStore } from './case.store.js';

@Global()
@Module({
  providers: [CaseStore, { provide: CLOCK, useValue: systemClock }],
  exports: [CaseStore, CLOCK],
})
export class StoreModule {}

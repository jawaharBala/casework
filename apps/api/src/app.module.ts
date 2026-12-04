import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CasesController } from './cases/cases.controller.js';
import { ApiExceptionFilter } from './common/api-exception.filter.js';
import { HealthController } from './health.controller.js';
import { LocksModule } from './locks/locks.module.js';
import { PartiesController } from './parties/parties.controller.js';
import { StoreModule } from './store/store.module.js';

@Module({
  imports: [StoreModule, LocksModule],
  controllers: [HealthController, CasesController, PartiesController],
  providers: [{ provide: APP_FILTER, useClass: ApiExceptionFilter }],
})
export class AppModule {}

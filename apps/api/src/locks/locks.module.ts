import { Module } from '@nestjs/common';
import { LockService } from './lock.service.js';
import { LocksGateway } from './locks.gateway.js';

@Module({
  providers: [LockService, LocksGateway],
  exports: [LockService],
})
export class LocksModule {}

import { Body, Controller, Get, Headers, HttpCode, Inject, Param, Patch, Post, Query } from '@nestjs/common';
import {
  caseListQuerySchema,
  createCaseSchema,
  LOCK_TOKEN_HEADER,
  updateCaseSchema,
  type Case,
  type CaseListQuery,
  type CreateCase,
  type UpdateCase,
} from '@casework/contracts';
import { CLOCK, type Clock } from '../common/clock.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { LockService } from '../locks/lock.service.js';
import { CaseStore } from '../store/case.store.js';
import { requireCase, requireEditableCase } from './case-guards.js';

@Controller('cases')
export class CasesController {
  private readonly store: CaseStore;
  private readonly locks: LockService;
  private readonly clock: Clock;

  constructor(@Inject(CaseStore) store: CaseStore, @Inject(LockService) locks: LockService, @Inject(CLOCK) clock: Clock) {
    this.store = store;
    this.locks = locks;
    this.clock = clock;
  }

  @Get()
  list(@Query(new ZodValidationPipe(caseListQuerySchema)) query: CaseListQuery): Case[] {
    return this.store.list(query);
  }

  @Get(':id')
  get(@Param('id') id: string): Case {
    return requireCase(this.store, id);
  }

  @Post()
  @HttpCode(201)
  create(@Body(new ZodValidationPipe(createCaseSchema)) body: CreateCase): Case {
    const openedOn = new Date(this.clock.now()).toISOString().slice(0, 10);
    return this.store.create(body, openedOn);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Headers(LOCK_TOKEN_HEADER) token: string | undefined,
    @Body(new ZodValidationPipe(updateCaseSchema)) body: UpdateCase,
  ): Case {
    const current = requireEditableCase(this.store, this.locks, id, token, body.version);
    const { version: _version, ...fields } = body;
    return this.store.save({ ...current, ...fields, version: current.version + 1 });
  }
}

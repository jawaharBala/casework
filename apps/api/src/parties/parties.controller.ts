import { Body, Controller, Get, Headers, Inject, Param, Patch } from '@nestjs/common';
import {
  checkShareTotal,
  LOCK_TOKEN_HEADER,
  partyChangesetSchema,
  partyFieldsSchema,
  toErrorDetails,
  type PartiesResponse,
  type PartyChangeset,
} from '@casework/contracts';
import { z } from 'zod';
import { ApiException } from '../common/api-exception.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { requireCase, requireEditableCase } from '../cases/case-guards.js';
import { LockService } from '../locks/lock.service.js';
import { CaseStore } from '../store/case.store.js';

const resultingPartiesSchema = z
  .array(partyFieldsSchema.extend({ id: z.string().optional() }))
  .superRefine((rows, ctx) => checkShareTotal(rows, ctx));

@Controller('cases/:caseId/parties')
export class PartiesController {
  private readonly store: CaseStore;
  private readonly locks: LockService;

  constructor(@Inject(CaseStore) store: CaseStore, @Inject(LockService) locks: LockService) {
    this.store = store;
    this.locks = locks;
  }

  @Get()
  list(@Param('caseId') caseId: string): PartiesResponse {
    const found = requireCase(this.store, caseId);
    return { caseVersion: found.version, parties: this.store.partiesOf(caseId) };
  }

  @Patch()
  apply(
    @Param('caseId') caseId: string,
    @Headers(LOCK_TOKEN_HEADER) token: string | undefined,
    @Body(new ZodValidationPipe(partyChangesetSchema)) changeset: PartyChangeset,
  ): PartiesResponse {
    const current = requireEditableCase(this.store, this.locks, caseId, token, changeset.version);
    const existing = this.store.partiesOf(caseId);
    const known = new Set(existing.map((party) => party.id));
    const unknown = [...changeset.deleted, ...changeset.updated.map((party) => party.id)].filter((id) => !known.has(id));
    if (unknown.length > 0) throw ApiException.notFound(`Party ${unknown.join(', ')}`);

    const deleted = new Set(changeset.deleted);
    const updates = new Map(changeset.updated.map((party) => [party.id, party]));
    const next = [
      ...existing
        .filter((party) => !deleted.has(party.id))
        .map(({ id, name, role, email, sharePct }) => updates.get(id) ?? { id, name, role, email, sharePct }),
      ...changeset.created,
    ];

    const checked = resultingPartiesSchema.safeParse(next);
    if (!checked.success) {
      throw new ApiException('VALIDATION_FAILED', 'Parties failed validation', toErrorDetails(checked.error.issues));
    }

    const parties = this.store.replaceParties(caseId, checked.data);
    const saved = this.store.save({ ...current, version: current.version + 1 });
    return { caseVersion: saved.version, parties };
  }
}

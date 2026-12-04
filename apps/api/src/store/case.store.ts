import { Injectable } from '@nestjs/common';
import type { Case, CaseListQuery, CreateCase, Party, PartyFields } from '@casework/contracts';
import { seedCases, seedParties } from './seed.js';

@Injectable()
export class CaseStore {
  private cases = new Map<string, Case>();
  private parties = new Map<string, Party[]>();
  private nextCaseNumber = 1001;
  private nextPartyNumber = 1;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.cases = new Map(seedCases().map((entry) => [entry.id, entry]));
    this.nextCaseNumber = 1001 + this.cases.size;
    this.nextPartyNumber = 1;
    this.parties = new Map();
    for (const [caseId, rows] of Object.entries(seedParties())) {
      this.parties.set(caseId, rows.map((row) => ({ ...row, id: this.newPartyId(), caseId })));
    }
  }

  list(query: CaseListQuery): Case[] {
    const needle = query.q?.toLowerCase();
    return [...this.cases.values()].filter((entry) => {
      if (query.status && entry.status !== query.status) return false;
      if (!needle) return true;
      return [entry.id, entry.title, entry.assignee].some((field) => field.toLowerCase().includes(needle));
    });
  }

  get(id: string): Case | undefined {
    return this.cases.get(id);
  }

  create(fields: CreateCase, openedOn: string): Case {
    const id = `CASE-${this.nextCaseNumber++}`;
    const created: Case = { ...fields, id, openedOn, version: 1 };
    this.cases.set(id, created);
    this.parties.set(id, []);
    return created;
  }

  save(next: Case): Case {
    this.cases.set(next.id, next);
    return next;
  }

  partiesOf(caseId: string): Party[] {
    return this.parties.get(caseId) ?? [];
  }

  replaceParties(caseId: string, rows: (PartyFields & { id?: string })[]): Party[] {
    const next = rows.map((row) => ({ ...row, id: row.id ?? this.newPartyId(), caseId }));
    this.parties.set(caseId, next);
    return next;
  }

  private newPartyId(): string {
    return `PTY-${String(this.nextPartyNumber++).padStart(4, '0')}`;
  }
}

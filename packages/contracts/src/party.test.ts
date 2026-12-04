import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { checkShareTotal, partyFieldsSchema } from './party.js';

const collection = z
  .array(partyFieldsSchema)
  .superRefine((rows, ctx) => checkShareTotal(rows, ctx));

const party = (sharePct: number) => ({ name: 'Ada Example', role: 'claimant' as const, email: '', sharePct });

describe('checkShareTotal', () => {
  it('accepts shares that total 100', () => {
    expect(collection.safeParse([party(60), party(40)]).success).toBe(true);
  });

  it('rejects shares that do not total 100', () => {
    const result = collection.safeParse([party(60), party(30)]);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Shares must total 100% (currently 90%)');
  });

  it('accepts an empty collection', () => {
    expect(collection.safeParse([]).success).toBe(true);
  });
});

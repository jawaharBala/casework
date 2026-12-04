import { z } from 'zod';

export const partyRoles = ['claimant', 'respondent', 'witness', 'counsel'] as const;

export const partyRoleSchema = z.enum(partyRoles);

export const PARTY_SHARE_TOTAL = 100;

export const partyFieldsSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  role: partyRoleSchema,
  email: z.union([z.literal(''), z.email('Enter a valid email')]),
  sharePct: z
    .number({ error: 'Share is required' })
    .min(0, 'Share cannot be negative')
    .max(100, 'Share cannot exceed 100'),
});

export const partySchema = partyFieldsSchema.extend({
  id: z.string().regex(/^PTY-\d{4}$/),
  caseId: z.string(),
});

export const partyListSchema = z.array(partySchema);

export const partyDraftSchema = partyFieldsSchema.extend({
  id: z.string().optional(),
});

export function checkShareTotal(
  rows: readonly { sharePct: number }[],
  ctx: z.RefinementCtx,
  path: (string | number)[] = [],
): void {
  if (rows.length === 0) return;
  const total = rows.reduce((sum, row) => sum + (Number.isFinite(row.sharePct) ? row.sharePct : 0), 0);
  if (Math.abs(total - PARTY_SHARE_TOTAL) > 0.001) {
    ctx.addIssue({
      code: 'custom',
      path,
      message: `Shares must total ${PARTY_SHARE_TOTAL}% (currently ${total}%)`,
    });
  }
}

export const partyChangesetSchema = z.object({
  version: z.number().int().nonnegative(),
  created: z.array(partyFieldsSchema),
  updated: z.array(partyFieldsSchema.extend({ id: z.string() })),
  deleted: z.array(z.string()),
});

export const partiesResponseSchema = z.object({
  caseVersion: z.number().int().nonnegative(),
  parties: partyListSchema,
});

export type PartyRole = z.infer<typeof partyRoleSchema>;
export type PartyFields = z.infer<typeof partyFieldsSchema>;
export type Party = z.infer<typeof partySchema>;
export type PartyDraft = z.infer<typeof partyDraftSchema>;
export type PartyChangeset = z.infer<typeof partyChangesetSchema>;
export type PartiesResponse = z.infer<typeof partiesResponseSchema>;

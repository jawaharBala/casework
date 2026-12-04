import { checkShareTotal, partyDraftSchema, partyRoles, type PartyRole } from '@casework/contracts';
import { defineTable } from '../../lib/table-form';

export const partyRoleLabels: Record<PartyRole, string> = {
  claimant: 'Claimant',
  respondent: 'Respondent',
  witness: 'Witness',
  counsel: 'Counsel',
};

export const partiesTable = defineTable({
  name: 'parties',
  rowSchema: partyDraftSchema,
  rowKey: 'id',
  summaryLabel: 'Total',
  columns: {
    name: { header: 'Name', editor: { kind: 'text', placeholder: 'Full name' }, summary: (_values, rows) => `${rows.length} parties` },
    role: {
      header: 'Role',
      width: 170,
      editor: { kind: 'select', options: partyRoles.map((role) => ({ value: role, label: partyRoleLabels[role] })) },
      format: (role) => partyRoleLabels[role],
    },
    email: { header: 'Email', editor: { kind: 'text', placeholder: 'name@example.com' } },
    sharePct: { header: 'Share %', width: 130, align: 'right', editor: { kind: 'number', min: 0, max: 100, step: 0.5 }, summary: 'sum' },
  },
  createRow: () => ({ id: undefined, name: '', role: 'claimant' as const, email: '', sharePct: 0 }),
  collectionRule: (rows, ctx) => checkShareTotal(rows, ctx),
});

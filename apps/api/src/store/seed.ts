import type { Case, Party } from '@casework/contracts';

type SeedParty = Omit<Party, 'id' | 'caseId'>;

const cases: Omit<Case, 'version'>[] = [
  { id: 'CASE-1001', title: 'Water damage claim, unit 4B', status: 'open', priority: 'high', assignee: 'R. Okafor', openedOn: '2026-08-03', description: 'Burst pipe on the floor above. Insurer and building management disagree on liability.' },
  { id: 'CASE-1002', title: 'Supplier contract dispute', status: 'pending', priority: 'medium', assignee: 'L. Brandt', openedOn: '2026-08-11', description: 'Late delivery penalties contested by the supplier.' },
  { id: 'CASE-1003', title: 'Warranty refusal, delivery van', status: 'open', priority: 'low', assignee: 'S. Iyer', openedOn: '2026-08-19', description: 'Gearbox fault reported inside the warranty window.' },
  { id: 'CASE-1004', title: 'Estate distribution review', status: 'closed', priority: 'medium', assignee: 'R. Okafor', openedOn: '2026-07-02', description: 'Distribution agreed by all beneficiaries.' },
  { id: 'CASE-1005', title: 'Lease termination notice', status: 'open', priority: 'medium', assignee: 'M. Duarte', openedOn: '2026-09-01', description: 'Tenant disputes the notice period.' },
  { id: 'CASE-1006', title: 'Workplace injury report', status: 'pending', priority: 'high', assignee: 'S. Iyer', openedOn: '2026-09-07', description: 'Awaiting the medical assessment.' },
  { id: 'CASE-1007', title: 'Shared driveway access', status: 'open', priority: 'low', assignee: 'L. Brandt', openedOn: '2026-09-15', description: 'Neighbours dispute a right of way.' },
  { id: 'CASE-1008', title: 'Partnership dissolution', status: 'open', priority: 'high', assignee: 'M. Duarte', openedOn: '2026-09-22', description: 'Three partners, assets to be divided by agreed shares.' },
  { id: 'CASE-1009', title: 'Software licence audit', status: 'closed', priority: 'low', assignee: 'R. Okafor', openedOn: '2026-06-14', description: 'Audit complete, no shortfall found.' },
  { id: 'CASE-1010', title: 'Event cancellation refund', status: 'pending', priority: 'medium', assignee: 'S. Iyer', openedOn: '2026-10-03', description: 'Venue refuses to refund the deposit.' },
  { id: 'CASE-1011', title: 'Boundary fence replacement', status: 'open', priority: 'low', assignee: 'L. Brandt', openedOn: '2026-10-12', description: 'Cost split between adjoining owners.' },
  { id: 'CASE-1012', title: 'Freight loss in transit', status: 'open', priority: 'high', assignee: 'M. Duarte', openedOn: '2026-10-28', description: 'Container reported lost between two ports.' },
];

const parties: Record<string, SeedParty[]> = {
  'CASE-1001': [
    { name: 'Avery Lin', role: 'claimant', email: 'avery.lin@example.com', sharePct: 60 },
    { name: 'Harbourview Management', role: 'respondent', email: 'claims@example.org', sharePct: 40 },
    { name: 'Jordan Pike', role: 'witness', email: '', sharePct: 0 },
  ],
  'CASE-1002': [
    { name: 'Northwind Parts', role: 'claimant', email: 'legal@example.net', sharePct: 50 },
    { name: 'Contoso Assembly', role: 'respondent', email: 'ops@example.com', sharePct: 50 },
  ],
  'CASE-1008': [
    { name: 'Priya Natarajan', role: 'claimant', email: 'priya@example.com', sharePct: 45 },
    { name: 'Tomás Reyes', role: 'claimant', email: 'tomas@example.com', sharePct: 35 },
    { name: 'Hana Kobayashi', role: 'claimant', email: 'hana@example.com', sharePct: 20 },
    { name: 'Morgan & Wells', role: 'counsel', email: 'office@example.org', sharePct: 0 },
  ],
  'CASE-1011': [
    { name: 'Dana Whitfield', role: 'claimant', email: '', sharePct: 50 },
    { name: 'Eli Marsh', role: 'respondent', email: '', sharePct: 50 },
  ],
};

export function seedCases(): Case[] {
  return cases.map((entry) => ({ ...entry, version: 1 }));
}

export function seedParties(): Record<string, SeedParty[]> {
  return structuredClone(parties);
}

import type { CasePriority, CaseStatus } from '@casework/contracts';
import type { SelectOption } from '../../ui';

export const caseStatusLabels: Record<CaseStatus, string> = {
  open: 'Open',
  pending: 'Pending',
  closed: 'Closed',
};

export const casePriorityLabels: Record<CasePriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

function toOptions<V extends string>(labels: Record<V, string>): SelectOption<V>[] {
  return (Object.keys(labels) as V[]).map((value) => ({ value, label: labels[value] }));
}

export const caseStatusOptions = toOptions(caseStatusLabels);
export const casePriorityOptions = toOptions(casePriorityLabels);

export const CASE_LOCK_KIND = 'case';

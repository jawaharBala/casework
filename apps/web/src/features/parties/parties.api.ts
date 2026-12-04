import { LOCK_TOKEN_HEADER, partiesResponseSchema, type PartyChangeset } from '@casework/contracts';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api';
import { caseKeys } from '../cases/cases.api';

export const partyKeys = {
  forCase: (caseId: string) => [...caseKeys.detail(caseId), 'parties'] as const,
};

export const partiesQuery = (caseId: string) =>
  queryOptions({
    queryKey: partyKeys.forCase(caseId),
    queryFn: ({ signal }) => apiRequest(`/cases/${encodeURIComponent(caseId)}/parties`, { schema: partiesResponseSchema, signal }),
  });

export function useParties(caseId: string) {
  return useQuery(partiesQuery(caseId));
}

export function useSaveParties(caseId: string, lockToken: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changeset: PartyChangeset) =>
      apiRequest(`/cases/${encodeURIComponent(caseId)}/parties`, {
        method: 'PATCH',
        body: changeset,
        headers: lockToken ? { [LOCK_TOKEN_HEADER]: lockToken } : {},
        schema: partiesResponseSchema,
      }),
    onSuccess: (response) => {
      client.setQueryData(partyKeys.forCase(caseId), response);
      return client.invalidateQueries({ queryKey: caseKeys.detail(caseId), exact: true });
    },
    meta: { successMessage: 'Parties saved' },
  });
}

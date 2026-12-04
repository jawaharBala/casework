import {
  caseListSchema,
  caseSchema,
  LOCK_TOKEN_HEADER,
  type Case,
  type CaseListQuery,
  type CreateCase,
  type UpdateCase,
} from '@casework/contracts';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api';

export const caseKeys = {
  all: ['cases'] as const,
  lists: () => [...caseKeys.all, 'list'] as const,
  list: (query: CaseListQuery) => [...caseKeys.lists(), query] as const,
  detail: (id: string) => [...caseKeys.all, 'detail', id] as const,
};

function toSearch(query: CaseListQuery): string {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.q) params.set('q', query.q);
  const search = params.toString();
  return search === '' ? '' : `?${search}`;
}

export const casesQuery = (query: CaseListQuery) =>
  queryOptions({
    queryKey: caseKeys.list(query),
    queryFn: ({ signal }) => apiRequest(`/cases${toSearch(query)}`, { schema: caseListSchema, signal }),
    placeholderData: (previous) => previous,
  });

export const caseQuery = (id: string) =>
  queryOptions({
    queryKey: caseKeys.detail(id),
    queryFn: ({ signal }) => apiRequest(`/cases/${encodeURIComponent(id)}`, { schema: caseSchema, signal }),
  });

export function useCases(query: CaseListQuery) {
  return useQuery(casesQuery(query));
}

export function useCase(id: string) {
  return useQuery(caseQuery(id));
}

export function useCreateCase() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCase) => apiRequest('/cases', { method: 'POST', body, schema: caseSchema }),
    onSuccess: (created) => {
      client.setQueryData(caseKeys.detail(created.id), created);
      return client.invalidateQueries({ queryKey: caseKeys.lists() });
    },
    meta: { successMessage: 'Case created' },
  });
}

export function useUpdateCase(id: string, lockToken: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateCase) =>
      apiRequest(`/cases/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body,
        headers: lockToken ? { [LOCK_TOKEN_HEADER]: lockToken } : {},
        schema: caseSchema,
      }),
    onSuccess: (updated: Case) => {
      client.setQueryData(caseKeys.detail(id), updated);
      return client.invalidateQueries({ queryKey: caseKeys.lists() });
    },
    meta: { successMessage: 'Case saved' },
  });
}

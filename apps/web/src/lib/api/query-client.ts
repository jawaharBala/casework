import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { errorMessage, isApiError } from './api-error';

export interface Notifier {
  notify(message: string, severity: 'success' | 'error' | 'info'): void;
}

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { errorMessage?: string; silent?: boolean };
    mutationMeta: { successMessage?: string; errorMessage?: string; silent?: boolean };
  }
}

export function createQueryClient(notifier: Notifier): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.meta?.silent || query.state.data !== undefined) return;
        notifier.notify(query.meta?.errorMessage ?? errorMessage(error), 'error');
      },
    }),
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _context, mutation) => {
        const message = mutation.meta?.successMessage;
        if (message) notifier.notify(message, 'success');
      },
      onError: (error, _variables, _context, mutation) => {
        if (mutation.meta?.silent || isApiError(error, 'VALIDATION_FAILED')) return;
        notifier.notify(mutation.meta?.errorMessage ?? errorMessage(error), 'error');
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => !isApiError(error) || (error.status >= 500 && failureCount < 2),
      },
      mutations: { retry: false },
    },
  });
}

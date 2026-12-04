import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { LockProvider, type LockClient } from '../lib/locks';
import { ShortcutProvider } from '../lib/shortcuts';
import { buildTheme } from '../theme/theme';
import { createFakeLockClient } from './fake-lock-client';

export interface ProviderOptions {
  lockClient?: LockClient;
  queryClient?: QueryClient;
}

function TestProviders({ children, lockClient, queryClient }: ProviderOptions & { children: ReactNode }) {
  const client = queryClient ?? new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return (
    <ThemeProvider theme={buildTheme('light')}>
      <QueryClientProvider client={client}>
        <LockProvider client={lockClient ?? createFakeLockClient()}>
          <ShortcutProvider>{children}</ShortcutProvider>
        </LockProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export function renderWithProviders(ui: ReactElement, options: ProviderOptions & Omit<RenderOptions, 'wrapper'> = {}) {
  const { lockClient, queryClient, ...rest } = options;
  return render(ui, {
    wrapper: ({ children }) => (
      <TestProviders lockClient={lockClient} queryClient={queryClient}>
        {children}
      </TestProviders>
    ),
    ...rest,
  });
}

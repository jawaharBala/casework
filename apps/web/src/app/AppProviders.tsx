import { CssBaseline, useMediaQuery } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import type { LockClient } from '../lib/locks';
import { LockProvider } from '../lib/locks';
import { NotificationHost, type NotificationStore } from '../lib/notifications';
import { ShortcutProvider } from '../lib/shortcuts';
import { buildTheme } from '../theme/theme';

export interface AppProvidersProps {
  queryClient: QueryClient;
  notifications: NotificationStore;
  lockClient: LockClient;
  children: ReactNode;
}

export function AppProviders({ queryClient, notifications, lockClient, children }: AppProvidersProps) {
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const theme = useMemo(() => buildTheme(prefersDark ? 'dark' : 'light'), [prefersDark]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <LockProvider client={lockClient}>
          <ShortcutProvider>
            {children}
            <NotificationHost store={notifications} />
          </ShortcutProvider>
        </LockProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import type { Preview } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { LockProvider, type LockClient } from '../src/lib/locks';
import { ShortcutProvider } from '../src/lib/shortcuts';
import { buildTheme } from '../src/theme/theme';

const staticLockClient: LockClient = {
  user: 'Storybook',
  acquire: async () => ({ ok: true, token: 'story', expiresAt: Date.now() + 15_000 }),
  renew: async () => ({ ok: true, token: 'story', expiresAt: Date.now() + 15_000 }),
  release: () => undefined,
  watch: () => () => undefined,
  onReconnect: () => () => undefined,
  close: () => undefined,
};

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

const preview: Preview = {
  parameters: {
    a11y: { test: 'error' },
    controls: { expanded: true },
  },
  globalTypes: {
    scheme: {
      description: 'Colour scheme',
      toolbar: { title: 'Scheme', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { scheme: 'light' },
  decorators: [
    (Story, context) => (
      <ThemeProvider theme={buildTheme(context.globals.scheme === 'dark' ? 'dark' : 'light')}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          <LockProvider client={staticLockClient}>
            <ShortcutProvider>
              <MemoryRouter>
                <Story />
              </MemoryRouter>
            </ShortcutProvider>
          </LockProvider>
        </QueryClientProvider>
      </ThemeProvider>
    ),
  ],
};

export default preview;

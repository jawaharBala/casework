import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppProviders } from './app/AppProviders';
import { routes } from './app/routes';
import { sessionUser } from './app/session-user';
import { createQueryClient } from './lib/api';
import { createSocketLockClient } from './lib/locks';
import { createNotificationStore } from './lib/notifications';

const notifications = createNotificationStore();
const queryClient = createQueryClient(notifications);
const lockClient = createSocketLockClient(sessionUser());
const router = createBrowserRouter(routes);

const root = document.getElementById('root');
if (root === null) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <AppProviders queryClient={queryClient} notifications={notifications} lockClient={lockClient}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);

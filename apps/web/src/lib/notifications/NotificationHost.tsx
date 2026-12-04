import { Alert, Snackbar } from '@mui/material';
import { useSyncExternalStore } from 'react';
import type { NotificationStore } from './notification-store';

export interface NotificationHostProps {
  store: NotificationStore;
}

export function NotificationHost({ store }: NotificationHostProps) {
  const current = useSyncExternalStore(store.subscribe, store.current, store.current);
  const close = () => {
    if (current) store.dismiss(current.id);
  };
  return (
    <Snackbar
      key={current?.id}
      open={current !== null}
      autoHideDuration={current?.severity === 'error' ? 8000 : 4000}
      onClose={(_event, reason) => {
        if (reason !== 'clickaway') close();
      }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert onClose={close} severity={current?.severity ?? 'info'} variant="filled" sx={{ width: '100%' }}>
        {current?.message}
      </Alert>
    </Snackbar>
  );
}

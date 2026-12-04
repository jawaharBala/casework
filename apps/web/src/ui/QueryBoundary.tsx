import { Alert, AlertTitle, Box, Button, CircularProgress, Typography } from '@mui/material';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { errorMessage } from '../lib/api';

export interface QueryBoundaryProps<T> {
  query: UseQueryResult<T>;
  loadingLabel?: string;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}

export function QueryBoundary<T>({ query, loadingLabel = 'Loading', isEmpty, empty, children }: QueryBoundaryProps<T>) {
  if (query.isPending) {
    return (
      <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 6, justifyContent: 'center' }}>
        <CircularProgress size={20} aria-hidden />
        <Typography color="text.secondary">{loadingLabel}…</Typography>
      </Box>
    );
  }
  if (query.isError) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => void query.refetch()}>
            Retry
          </Button>
        }
      >
        <AlertTitle>Could not load</AlertTitle>
        {errorMessage(query.error)}
      </Alert>
    );
  }
  if (isEmpty?.(query.data)) {
    return (
      <Box sx={{ py: 6, textAlign: 'center' }}>
        <Typography color="text.secondary">{empty ?? 'Nothing here yet.'}</Typography>
      </Box>
    );
  }
  return <>{children(query.data)}</>;
}

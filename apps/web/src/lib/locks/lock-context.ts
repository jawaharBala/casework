import { createContext, useContext } from 'react';
import type { LockClient } from './lock-client';

export const LockContext = createContext<LockClient | null>(null);

export function useLockClient(): LockClient {
  const client = useContext(LockContext);
  if (client === null) throw new Error('useLockClient must be used inside <LockProvider>');
  return client;
}

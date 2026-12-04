import type { ReactNode } from 'react';
import type { LockClient } from './lock-client';
import { LockContext } from './lock-context';

export interface LockProviderProps {
  client: LockClient;
  children: ReactNode;
}

export function LockProvider({ client, children }: LockProviderProps) {
  return <LockContext.Provider value={client}>{children}</LockContext.Provider>;
}

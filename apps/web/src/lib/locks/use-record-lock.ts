import { LOCK_HEARTBEAT_MS, type LockHolder } from '@casework/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLockClient } from './lock-context';

export type RecordLockStatus = 'idle' | 'acquiring' | 'held' | 'denied' | 'lost';

export interface RecordLock {
  status: RecordLockStatus;
  isHeld: boolean;
  token: string | null;
  holder: LockHolder | null;
  heldByOther: boolean;
  acquire: () => Promise<boolean>;
  release: () => void;
}

export interface UseRecordLockOptions {
  heartbeatMs?: number;
}

export function useRecordLock(resource: string, { heartbeatMs = LOCK_HEARTBEAT_MS }: UseRecordLockOptions = {}): RecordLock {
  const client = useLockClient();
  const [status, setStatus] = useState<RecordLockStatus>('idle');
  const [token, setToken] = useState<string | null>(null);
  const [holder, setHolder] = useState<LockHolder | null>(null);
  const tokenRef = useRef<string | null>(null);

  const setHeld = useCallback((next: string | null) => {
    tokenRef.current = next;
    setToken(next);
  }, []);

  const acquire = useCallback(async () => {
    setStatus('acquiring');
    const ack = await client.acquire(resource);
    if (ack.ok) {
      setHeld(ack.token);
      setHolder({ name: client.user, expiresAt: ack.expiresAt });
      setStatus('held');
      return true;
    }
    setHeld(null);
    setHolder(ack.holder);
    setStatus('denied');
    return false;
  }, [client, resource, setHeld]);

  const release = useCallback(() => {
    const current = tokenRef.current;
    if (current !== null) client.release(resource, current);
    setHeld(null);
    setStatus('idle');
  }, [client, resource, setHeld]);

  useEffect(
    () =>
      client.watch(resource, (change) => {
        if (tokenRef.current !== null) return;
        setHolder(change.holder);
        setStatus((previous) => (change.holder === null && previous === 'denied' ? 'idle' : previous));
      }),
    [client, resource],
  );

  useEffect(() => {
    if (token === null) return;
    const timer = window.setInterval(async () => {
      const ack = await client.renew(resource, token);
      if (tokenRef.current !== token) return;
      if (ack.ok) {
        setHolder({ name: client.user, expiresAt: ack.expiresAt });
        return;
      }
      setHeld(null);
      setHolder(ack.holder);
      setStatus('lost');
    }, heartbeatMs);
    return () => window.clearInterval(timer);
  }, [client, resource, token, heartbeatMs, setHeld]);

  useEffect(
    () =>
      client.onReconnect(async () => {
        if (tokenRef.current === null) return;
        const ack = await client.acquire(resource);
        if (ack.ok) {
          setHeld(ack.token);
          return;
        }
        setHeld(null);
        setHolder(ack.holder);
        setStatus('lost');
      }),
    [client, resource, setHeld],
  );

  useEffect(() => {
    const onPageHide = () => {
      if (tokenRef.current !== null) client.release(resource, tokenRef.current);
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      onPageHide();
      tokenRef.current = null;
    };
  }, [client, resource]);

  return {
    status,
    isHeld: status === 'held',
    token,
    holder,
    heldByOther: status !== 'held' && holder !== null,
    acquire,
    release,
  };
}

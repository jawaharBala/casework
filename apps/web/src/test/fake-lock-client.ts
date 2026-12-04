import type { LockAck, LockChanged } from '@casework/contracts';
import { vi } from 'vitest';
import type { LockClient } from '../lib/locks';

export interface FakeLockClient extends LockClient {
  acquire: ReturnType<typeof vi.fn<LockClient['acquire']>>;
  renew: ReturnType<typeof vi.fn<LockClient['renew']>>;
  release: ReturnType<typeof vi.fn<LockClient['release']>>;
  emitChange: (change: LockChanged) => void;
  emitReconnect: () => void;
}

export function createFakeLockClient(user = 'Ada'): FakeLockClient {
  const watchers = new Map<string, Set<(change: LockChanged) => void>>();
  const reconnectListeners = new Set<() => void>();
  const granted: LockAck = { ok: true, token: 'token-1', expiresAt: Date.now() + 15_000 };
  return {
    user,
    acquire: vi.fn<LockClient['acquire']>(async () => granted),
    renew: vi.fn<LockClient['renew']>(async () => granted),
    release: vi.fn<LockClient['release']>(),
    watch(resource, listener) {
      const set = watchers.get(resource) ?? new Set();
      set.add(listener);
      watchers.set(resource, set);
      return () => set.delete(listener);
    },
    onReconnect(listener) {
      reconnectListeners.add(listener);
      return () => reconnectListeners.delete(listener);
    },
    close: vi.fn(),
    emitChange(change) {
      watchers.get(change.resource)?.forEach((listener) => listener(change));
    },
    emitReconnect() {
      reconnectListeners.forEach((listener) => listener());
    },
  };
}

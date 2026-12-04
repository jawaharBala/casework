import {
  LOCK_NAMESPACE,
  lockAckSchema,
  lockChangedSchema,
  lockEvents,
  type LockAck,
  type LockChanged,
} from '@casework/contracts';
import { io, type Socket } from 'socket.io-client';

export interface LockClient {
  readonly user: string;
  acquire: (resource: string) => Promise<LockAck>;
  renew: (resource: string, token: string) => Promise<LockAck>;
  release: (resource: string, token: string) => void;
  watch: (resource: string, listener: (change: LockChanged) => void) => () => void;
  onReconnect: (listener: () => void) => () => void;
  close: () => void;
}

const ACK_TIMEOUT_MS = 4000;

const failedAck: LockAck = { ok: false, reason: 'invalid', holder: null };

export function createSocketLockClient(user: string, url = ''): LockClient {
  const socket: Socket = io(`${url}${LOCK_NAMESPACE}`, {
    auth: { user },
    transports: ['websocket'],
    reconnectionDelayMax: 4000,
  });
  const watchers = new Map<string, Set<(change: LockChanged) => void>>();

  socket.on(lockEvents.changed, (payload: unknown) => {
    const parsed = lockChangedSchema.safeParse(payload);
    if (!parsed.success) return;
    watchers.get(parsed.data.resource)?.forEach((listener) => listener(parsed.data));
  });

  socket.io.on('reconnect', () => {
    for (const resource of watchers.keys()) socket.emit(lockEvents.watch, { resource });
  });

  const request = async (event: string, payload: object): Promise<LockAck> => {
    try {
      const response: unknown = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, payload);
      const parsed = lockAckSchema.safeParse(response);
      return parsed.success ? parsed.data : failedAck;
    } catch {
      return failedAck;
    }
  };

  return {
    user,
    acquire: (resource) => request(lockEvents.acquire, { resource }),
    renew: (resource, token) => request(lockEvents.renew, { resource, token }),
    release: (resource, token) => {
      socket.emit(lockEvents.release, { resource, token });
    },
    watch(resource, listener) {
      let set = watchers.get(resource);
      if (set === undefined) {
        set = new Set();
        watchers.set(resource, set);
        socket.emit(lockEvents.watch, { resource });
      }
      set.add(listener);
      return () => {
        const current = watchers.get(resource);
        current?.delete(listener);
        if (current?.size === 0) {
          watchers.delete(resource);
          socket.emit(lockEvents.unwatch, { resource });
        }
      };
    },
    onReconnect(listener) {
      socket.io.on('reconnect', listener);
      return () => socket.io.off('reconnect', listener);
    },
    close: () => socket.close(),
  };
}

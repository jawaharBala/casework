import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeLockClient, type FakeLockClient } from '../../test/fake-lock-client';
import { LockProvider } from './LockProvider';
import { useRecordLock } from './use-record-lock';

const resource = 'case:CASE-1001';

function setup(client: FakeLockClient) {
  const wrapper = ({ children }: { children: ReactNode }) => <LockProvider client={client}>{children}</LockProvider>;
  return renderHook(() => useRecordLock(resource, { heartbeatMs: 1000 }), { wrapper });
}

describe('useRecordLock', () => {
  let client: FakeLockClient;

  beforeEach(() => {
    vi.useFakeTimers();
    client = createFakeLockClient('Ada');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('acquires the lock and renews it on every heartbeat', async () => {
    const { result } = setup(client);
    await act(() => result.current.acquire());
    expect(result.current.status).toBe('held');
    expect(result.current.token).toBe('token-1');

    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(client.renew).toHaveBeenCalledTimes(3);
    expect(client.renew).toHaveBeenLastCalledWith(resource, 'token-1');
  });

  it('reports who holds the lock when it is denied, and clears when they leave', async () => {
    client.acquire.mockResolvedValueOnce({ ok: false, reason: 'held', holder: { name: 'Grace', expiresAt: 1 } });
    const { result } = setup(client);
    await act(() => result.current.acquire());
    expect(result.current).toMatchObject({ status: 'denied', heldByOther: true, holder: { name: 'Grace' } });

    act(() => client.emitChange({ resource, holder: null }));
    expect(result.current).toMatchObject({ status: 'idle', heldByOther: false, holder: null });
  });

  it('marks the lock lost when a heartbeat is rejected', async () => {
    const { result } = setup(client);
    await act(() => result.current.acquire());
    client.renew.mockResolvedValueOnce({ ok: false, reason: 'expired', holder: null });

    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(result.current.status).toBe('lost');
    expect(result.current.token).toBeNull();

    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(client.renew).toHaveBeenCalledTimes(1);
  });

  it('re-acquires after a reconnect because the server released it on disconnect', async () => {
    const { result } = setup(client);
    await act(() => result.current.acquire());
    client.acquire.mockResolvedValueOnce({ ok: true, token: 'token-2', expiresAt: 2 });

    await act(async () => client.emitReconnect());
    expect(client.acquire).toHaveBeenCalledTimes(2);
    expect(result.current.token).toBe('token-2');
  });

  it('releases explicitly and on unmount', async () => {
    const { result, unmount } = setup(client);
    await act(() => result.current.acquire());
    act(() => result.current.release());
    expect(client.release).toHaveBeenCalledWith(resource, 'token-1');
    expect(result.current.status).toBe('idle');

    await act(() => result.current.acquire());
    unmount();
    expect(client.release).toHaveBeenCalledTimes(2);
  });
});

import { LOCK_TTL_MS } from '@casework/contracts';
import type { Clock } from '../common/clock.js';
import { LockService } from './lock.service.js';

class FakeClock implements Clock {
  current = 1_000_000;
  now(): number {
    return this.current;
  }
  advance(ms: number): void {
    this.current += ms;
  }
}

describe('LockService', () => {
  let clock: FakeClock;
  let locks: LockService;

  beforeEach(() => {
    clock = new FakeClock();
    locks = new LockService(clock);
  });

  it('grants a free lock and reports the holder', () => {
    const ack = locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    expect(ack.ok).toBe(true);
    expect(locks.holderOf('case:CASE-1001')).toEqual({ name: 'Ada', expiresAt: clock.current + LOCK_TTL_MS });
  });

  it('denies a lock held by someone else and names the holder', () => {
    locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    const ack = locks.acquire('case:CASE-1001', 'socket-b', 'Grace');
    expect(ack).toEqual({ ok: false, reason: 'held', holder: { name: 'Ada', expiresAt: clock.current + LOCK_TTL_MS } });
  });

  it('is re-entrant for the same owner and keeps the token', () => {
    const first = locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    const second = locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    expect(first.ok && second.ok && first.token === second.token).toBe(true);
  });

  it('extends the lease on renew', () => {
    const ack = locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    if (!ack.ok) throw new Error('expected lock');
    clock.advance(LOCK_TTL_MS - 1);
    expect(locks.renew('case:CASE-1001', ack.token).ok).toBe(true);
    clock.advance(LOCK_TTL_MS - 1);
    expect(locks.verify('case:CASE-1001', ack.token)).toBe(true);
  });

  it('expires a lease that is not renewed, so another user can take it', () => {
    const ack = locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    if (!ack.ok) throw new Error('expected lock');
    clock.advance(LOCK_TTL_MS);
    expect(locks.renew('case:CASE-1001', ack.token)).toEqual({ ok: false, reason: 'expired', holder: null });
    expect(locks.acquire('case:CASE-1001', 'socket-b', 'Grace').ok).toBe(true);
  });

  it('rejects a renew with the wrong token', () => {
    locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    expect(locks.renew('case:CASE-1001', 'forged').ok).toBe(false);
  });

  it('only releases with the matching token', () => {
    const ack = locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    if (!ack.ok) throw new Error('expected lock');
    expect(locks.release('case:CASE-1001', 'forged')).toBe(false);
    expect(locks.release('case:CASE-1001', ack.token)).toBe(true);
    expect(locks.holderOf('case:CASE-1001')).toBeNull();
  });

  it('releases every lock an owner holds when it disconnects', () => {
    locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    locks.acquire('case:CASE-1002', 'socket-a', 'Ada');
    locks.acquire('case:CASE-1003', 'socket-b', 'Grace');
    expect(locks.releaseOwner('socket-a').sort()).toEqual(['case:CASE-1001', 'case:CASE-1002']);
    expect(locks.holderOf('case:CASE-1003')?.name).toBe('Grace');
  });

  it('sweeps expired leases and notifies listeners', () => {
    const changes: [string, unknown][] = [];
    locks.onChange((resource, holder) => changes.push([resource, holder]));
    locks.acquire('case:CASE-1001', 'socket-a', 'Ada');
    clock.advance(LOCK_TTL_MS + 1);
    expect(locks.sweep()).toEqual(['case:CASE-1001']);
    expect(changes.at(-1)).toEqual(['case:CASE-1001', null]);
  });
});

import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { LOCK_TTL_MS, type LockAck, type LockHolder } from '@casework/contracts';
import { randomUUID } from 'node:crypto';
import { CLOCK, type Clock } from '../common/clock.js';

interface LockRecord {
  resource: string;
  token: string;
  ownerId: string;
  ownerName: string;
  expiresAt: number;
}

export type LockChangeListener = (resource: string, holder: LockHolder | null) => void;

export const LOCK_SWEEP_MS = 1_000;

@Injectable()
export class LockService implements OnModuleInit, OnModuleDestroy {
  private readonly locks = new Map<string, LockRecord>();
  private readonly listeners = new Set<LockChangeListener>();
  private readonly clock: Clock;
  private sweeper: NodeJS.Timeout | undefined;
  ttlMs = LOCK_TTL_MS;

  constructor(@Inject(CLOCK) clock: Clock) {
    this.clock = clock;
  }

  onModuleInit(): void {
    this.sweeper = setInterval(() => this.sweep(), LOCK_SWEEP_MS);
    this.sweeper.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.sweeper);
  }

  onChange(listener: LockChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  holderOf(resource: string): LockHolder | null {
    const record = this.live(resource);
    return record ? { name: record.ownerName, expiresAt: record.expiresAt } : null;
  }

  acquire(resource: string, ownerId: string, ownerName: string): LockAck {
    const existing = this.live(resource);
    if (existing && existing.ownerId !== ownerId) {
      return { ok: false, reason: 'held', holder: { name: existing.ownerName, expiresAt: existing.expiresAt } };
    }
    const record: LockRecord = {
      resource,
      token: existing?.token ?? randomUUID(),
      ownerId,
      ownerName,
      expiresAt: this.clock.now() + this.ttlMs,
    };
    this.locks.set(resource, record);
    this.emit(resource);
    return { ok: true, token: record.token, expiresAt: record.expiresAt };
  }

  renew(resource: string, token: string): LockAck {
    const record = this.live(resource);
    if (!record) return { ok: false, reason: 'expired', holder: null };
    if (record.token !== token) {
      return { ok: false, reason: 'invalid', holder: { name: record.ownerName, expiresAt: record.expiresAt } };
    }
    record.expiresAt = this.clock.now() + this.ttlMs;
    return { ok: true, token: record.token, expiresAt: record.expiresAt };
  }

  release(resource: string, token: string): boolean {
    const record = this.locks.get(resource);
    if (!record || record.token !== token) return false;
    this.locks.delete(resource);
    this.emit(resource);
    return true;
  }

  releaseOwner(ownerId: string): string[] {
    const released: string[] = [];
    for (const record of this.locks.values()) {
      if (record.ownerId !== ownerId) continue;
      this.locks.delete(record.resource);
      released.push(record.resource);
      this.emit(record.resource);
    }
    return released;
  }

  verify(resource: string, token: string | undefined): boolean {
    const record = this.live(resource);
    return record !== undefined && token !== undefined && record.token === token;
  }

  sweep(): string[] {
    const now = this.clock.now();
    const expired: string[] = [];
    for (const record of this.locks.values()) {
      if (record.expiresAt > now) continue;
      this.locks.delete(record.resource);
      expired.push(record.resource);
      this.emit(record.resource);
    }
    return expired;
  }

  private live(resource: string): LockRecord | undefined {
    const record = this.locks.get(resource);
    if (!record) return undefined;
    if (record.expiresAt > this.clock.now()) return record;
    this.locks.delete(resource);
    this.emit(resource);
    return undefined;
  }

  private emit(resource: string): void {
    const holder = this.holderOfUnchecked(resource);
    this.listeners.forEach((listener) => listener(resource, holder));
  }

  private holderOfUnchecked(resource: string): LockHolder | null {
    const record = this.locks.get(resource);
    return record ? { name: record.ownerName, expiresAt: record.expiresAt } : null;
  }
}

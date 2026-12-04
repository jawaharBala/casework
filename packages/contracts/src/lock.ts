import { z } from 'zod';

export const LOCK_NAMESPACE = '/locks';
export const LOCK_TTL_MS = 15_000;
export const LOCK_HEARTBEAT_MS = 5_000;
export const LOCK_TOKEN_HEADER = 'x-lock-token';

export const lockEvents = {
  acquire: 'lock:acquire',
  renew: 'lock:renew',
  release: 'lock:release',
  watch: 'lock:watch',
  unwatch: 'lock:unwatch',
  changed: 'lock:changed',
} as const;

export const lockResourceSchema = z.string().regex(/^[a-z]+:[A-Za-z0-9-]+$/);

export const lockHolderSchema = z.object({
  name: z.string(),
  expiresAt: z.number(),
});

export const lockRequestSchema = z.object({
  resource: lockResourceSchema,
});

export const lockTokenRequestSchema = lockRequestSchema.extend({
  token: z.string(),
});

export const lockAckSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), token: z.string(), expiresAt: z.number() }),
  z.object({ ok: z.literal(false), reason: z.enum(['held', 'invalid', 'expired']), holder: lockHolderSchema.nullable() }),
]);

export const lockChangedSchema = z.object({
  resource: lockResourceSchema,
  holder: lockHolderSchema.nullable(),
});

export const lockHandshakeSchema = z.object({
  user: z.string().trim().min(1).max(40),
});

export function lockResource(kind: string, id: string): string {
  return `${kind}:${id}`;
}

export type LockHolder = z.infer<typeof lockHolderSchema>;
export type LockRequest = z.infer<typeof lockRequestSchema>;
export type LockTokenRequest = z.infer<typeof lockTokenRequestSchema>;
export type LockAck = z.infer<typeof lockAckSchema>;
export type LockChanged = z.infer<typeof lockChangedSchema>;

import { Inject, Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
} from '@nestjs/websockets';
import {
  LOCK_NAMESPACE,
  lockEvents,
  lockHandshakeSchema,
  lockRequestSchema,
  lockTokenRequestSchema,
  type LockAck,
  type LockChanged,
} from '@casework/contracts';
import type { Namespace, Socket } from 'socket.io';
import { LockService } from './lock.service.js';

const invalidRequest: LockAck = { ok: false, reason: 'invalid', holder: null };

function room(resource: string): string {
  return `lock:${resource}`;
}

interface SocketData {
  user: string;
}

@WebSocketGateway({ namespace: LOCK_NAMESPACE, cors: { origin: true } })
export class LocksGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Namespace;
  private readonly logger = new Logger(LocksGateway.name);
  private readonly locks: LockService;

  constructor(@Inject(LockService) locks: LockService) {
    this.locks = locks;
  }

  afterInit(): void {
    this.locks.onChange((resource, holder) => {
      const payload: LockChanged = { resource, holder };
      this.server.to(room(resource)).emit(lockEvents.changed, payload);
    });
  }

  handleConnection(client: Socket): void {
    const handshake = lockHandshakeSchema.safeParse(client.handshake.auth);
    if (!handshake.success) {
      client.disconnect(true);
      return;
    }
    (client.data as SocketData).user = handshake.data.user;
  }

  handleDisconnect(client: Socket): void {
    const released = this.locks.releaseOwner(client.id);
    if (released.length > 0) this.logger.log(`Released ${released.join(', ')} after ${client.id} disconnected`);
  }

  @SubscribeMessage(lockEvents.acquire)
  acquire(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): LockAck {
    const request = lockRequestSchema.safeParse(body);
    if (!request.success) return invalidRequest;
    return this.locks.acquire(request.data.resource, client.id, (client.data as SocketData).user);
  }

  @SubscribeMessage(lockEvents.renew)
  renew(@MessageBody() body: unknown): LockAck {
    const request = lockTokenRequestSchema.safeParse(body);
    if (!request.success) return invalidRequest;
    return this.locks.renew(request.data.resource, request.data.token);
  }

  @SubscribeMessage(lockEvents.release)
  release(@MessageBody() body: unknown): { ok: boolean } {
    const request = lockTokenRequestSchema.safeParse(body);
    if (!request.success) return { ok: false };
    return { ok: this.locks.release(request.data.resource, request.data.token) };
  }

  @SubscribeMessage(lockEvents.watch)
  async watch(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): Promise<LockChanged | null> {
    const request = lockRequestSchema.safeParse(body);
    if (!request.success) return null;
    await client.join(room(request.data.resource));
    const snapshot: LockChanged = { resource: request.data.resource, holder: this.locks.holderOf(request.data.resource) };
    client.emit(lockEvents.changed, snapshot);
    return snapshot;
  }

  @SubscribeMessage(lockEvents.unwatch)
  async unwatch(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): Promise<void> {
    const request = lockRequestSchema.safeParse(body);
    if (request.success) await client.leave(room(request.data.resource));
  }
}

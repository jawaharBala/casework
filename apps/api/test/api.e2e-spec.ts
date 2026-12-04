import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { LOCK_NAMESPACE, LOCK_TOKEN_HEADER, lockEvents, type LockAck, type LockChanged } from '@casework/contracts';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../src/app.factory.js';
import { AppModule } from '../src/app.module.js';

describe('casework API (e2e)', () => {
  let app: INestApplication<App>;
  let baseUrl: string;
  const sockets: Socket[] = [];

  const connect = async (user: string): Promise<Socket> => {
    const socket = io(`${baseUrl}${LOCK_NAMESPACE}`, { auth: { user }, transports: ['websocket'], forceNew: true });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', () => resolve());
      socket.once('connect_error', reject);
    });
    return socket;
  };

  const acquire = (socket: Socket, resource: string): Promise<LockAck> =>
    socket.timeout(2000).emitWithAck(lockEvents.acquire, { resource });

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication()) as INestApplication<App>;
    await app.listen(0);
    const address = app.getHttpServer().address();
    const port = typeof address === 'object' && address !== null ? address.port : 0;
    baseUrl = `http://localhost:${port}`;
  });

  afterEach(async () => {
    sockets.splice(0).forEach((socket) => socket.close());
    await app.close();
  });

  it('lists and filters cases', async () => {
    const response = await request(app.getHttpServer()).get('/api/cases?status=closed').expect(200);
    expect(response.body.every((entry: { status: string }) => entry.status === 'closed')).toBe(true);
  });

  it('returns the standard error envelope for validation failures', async () => {
    const response = await request(app.getHttpServer()).post('/api/cases').send({ title: 'x' }).expect(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details).toContainEqual({ path: 'title', message: 'Title must be at least 3 characters' });
  });

  it('returns NOT_FOUND in the envelope for unknown cases', async () => {
    const response = await request(app.getHttpServer()).get('/api/cases/CASE-9999').expect(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Case CASE-9999 was not found', status: 404, details: [] } });
  });

  it('refuses writes without a lock, accepts them with one, and detects stale versions', async () => {
    const body = { title: 'Water damage claim, unit 4C', status: 'open', priority: 'high', assignee: 'R. Okafor', description: '', version: 1 };
    await request(app.getHttpServer()).patch('/api/cases/CASE-1001').send(body).expect(423);

    const socket = await connect('Ada');
    const ack = await acquire(socket, 'case:CASE-1001');
    if (!ack.ok) throw new Error('expected lock');

    const saved = await request(app.getHttpServer())
      .patch('/api/cases/CASE-1001')
      .set(LOCK_TOKEN_HEADER, ack.token)
      .send(body)
      .expect(200);
    expect(saved.body.version).toBe(2);

    const stale = await request(app.getHttpServer()).patch('/api/cases/CASE-1001').set(LOCK_TOKEN_HEADER, ack.token).send(body).expect(409);
    expect(stale.body.error.code).toBe('VERSION_CONFLICT');
  });

  it('validates the resulting party collection, not just the changeset', async () => {
    const socket = await connect('Ada');
    const ack = await acquire(socket, 'case:CASE-1002');
    if (!ack.ok) throw new Error('expected lock');
    const parties = await request(app.getHttpServer()).get('/api/cases/CASE-1002/parties').expect(200);
    const [first] = parties.body.parties;

    const rejected = await request(app.getHttpServer())
      .patch('/api/cases/CASE-1002/parties')
      .set(LOCK_TOKEN_HEADER, ack.token)
      .send({ version: 1, created: [], updated: [{ ...first, sharePct: 70 }], deleted: [] })
      .expect(400);
    expect(rejected.body.error.details[0].message).toBe('Shares must total 100% (currently 120%)');

    const accepted = await request(app.getHttpServer())
      .patch('/api/cases/CASE-1002/parties')
      .set(LOCK_TOKEN_HEADER, ack.token)
      .send({
        version: 1,
        created: [{ name: 'New Counsel', role: 'counsel', email: '', sharePct: 0 }],
        updated: [],
        deleted: [],
      })
      .expect(200);
    expect(accepted.body.caseVersion).toBe(2);
    expect(accepted.body.parties).toHaveLength(3);
  });

  it('denies a held lock, then hands it over when the holder disconnects', async () => {
    const ada = await connect('Ada');
    const grace = await connect('Grace');
    const resource = 'case:CASE-1003';

    expect((await acquire(ada, resource)).ok).toBe(true);
    const denied = await acquire(grace, resource);
    expect(denied).toMatchObject({ ok: false, reason: 'held', holder: { name: 'Ada' } });

    const released = new Promise<LockChanged>((resolve) => {
      grace.on(lockEvents.changed, (change: LockChanged) => {
        if (change.holder === null) resolve(change);
      });
    });
    await grace.timeout(2000).emitWithAck(lockEvents.watch, { resource });
    ada.close();

    expect(await released).toEqual({ resource, holder: null });
    expect((await acquire(grace, resource)).ok).toBe(true);
  });
});

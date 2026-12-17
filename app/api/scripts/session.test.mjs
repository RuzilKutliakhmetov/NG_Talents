import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { createRequire } from 'node:module';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../dist/prisma/prisma.service.js';
import { AppModule } from '../dist/app.module.js';
import { HttpExceptionFilter } from '../dist/common/filters/http-exception.filter.js';

const { io } = createRequire(
  new URL('../../web/package.json', import.meta.url),
)('socket.io-client');

test(
  'parallel refresh, reconnect, single logout and all devices',
  { timeout: 30000 },
  async (t) => {
    const url = new URL(process.env.DATABASE_URL);
    assert.equal(process.env.SESSION_TEST, 'isolated');
    assert.equal(url.hostname, '127.0.0.1');
    assert.equal(url.pathname, '/ng_session_test');
    assert.equal(process.env.REDIS_HOST, '127.0.0.1');
    assert.equal(process.env.STORAGE_PROVIDER, 'local');
    const app = await NestFactory.create(AppModule, {
      logger: false,
      abortOnError: false,
    });
    t.after(() => app.close());
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.listen(0, '127.0.0.1');
    const origin = await app.getUrl();
    async function auth(route, { cookie, token, body } = {}) {
      const res = await fetch(origin + '/api/v1/auth/' + route, {
        method: route === 'me' ? 'GET' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(cookie ? { cookie } : {}),
          ...(token ? { authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      return {
        status: res.status,
        code: data.code,
        token: data.accessToken,
        cookie: res.headers.get('set-cookie')?.split(';')[0],
      };
    }
    const body = {
      email: randomUUID() + '@example.test',
      password: randomUUID(),
    };
    assert.equal(
      (
        await auth('register', {
          body: { ...body, firstName: 'Session', lastName: 'Test' },
        })
      ).status,
      201,
    );
    const a = await auth('login', { body });
    const b = await auth('login', { body });
    assert.ok(a.cookie && b.cookie);
    const refresh = async (cookie) => auth('refresh', { cookie });
    const pair = await Promise.all([refresh(a.cookie), refresh(a.cookie)]);
    assert.deepEqual(pair.map((r) => r.status).sort(), [201, 409]);
    const stale = pair.find((r) => r.status === 409);
    assert.equal(stale.code, 'AUTH_REFRESH_CONFLICT');
    assert.equal(stale.cookie, undefined);
    assert.equal(stale.token, undefined);
    const winner = pair.find((r) => r.status === 201);
    const next = await refresh(winner.cookie);
    assert.equal(next.status, 201);
    assert.equal((await auth('me', next)).status, 200);
    async function connect(token) {
      const socket = io(origin + '/events', {
        auth: { token },
        transports: ['websocket'],
        reconnection: false,
        autoConnect: false,
      });
      t.after(() => socket.disconnect());
      const ready = new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(Error('socket not authenticated')),
          4000,
        );
        socket.once('session:ready', () => {
          clearTimeout(timer);
          resolve();
        });
      });
      socket.connect();
      await ready;
      return socket;
    }
    const first = await connect(next.token);
    first.disconnect();
    const active = await connect(next.token);
    const independent = await connect(b.token);
    const disconnected = (s) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(Error('socket still active')),
          3000,
        );
        s.once('disconnect', () => {
          clearTimeout(timer);
          resolve();
        });
      });
    const jwt = app.get(JwtService);
    const { sub, sid, role } = jwt.verify(next.token);
    const short = jwt.sign({ sub, sid, role }, { expiresIn: 2 });
    const expiring = await connect(short);
    await disconnected(expiring);
    assert.equal((await auth('me', { token: short })).status, 401);
    const closed = disconnected(active);
    assert.equal((await auth('logout', next)).status, 201);
    await closed;
    assert.equal((await auth('me', next)).status, 401);
    assert.equal((await refresh(next.cookie)).status, 401);
    assert.equal((await auth('me', b)).status, 200);
    assert.ok(independent.connected);
    const replay = await auth('login', { body });
    const rotated = await refresh(replay.cookie);
    assert.equal(rotated.status, 201);
    await app.get(PrismaService).session.update({
      where: { id: jwt.verify(replay.token).sid },
      data: { lastUsedAt: new Date(Date.now() - 15000) },
    });
    assert.equal((await refresh(replay.cookie)).code, 'AUTH_SESSION_REUSED');
    assert.equal((await auth('me', rotated)).status, 401);
    assert.equal((await refresh(rotated.cookie)).status, 401);
    const c = await auth('login', { body });
    const allClosed = disconnected(independent);
    assert.equal((await auth('logout-all', c)).status, 201);
    await allClosed;
    assert.equal((await auth('me', b)).status, 401);
    assert.equal((await refresh(c.cookie)).status, 401);
  },
);

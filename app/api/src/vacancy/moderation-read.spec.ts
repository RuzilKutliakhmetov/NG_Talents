import { randomUUID } from 'node:crypto';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import { Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { it, expect } from 'vitest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '../generated/prisma/client.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { ModerationReadController } from './moderation-read.controller.js';
import { ModerationReadService } from './moderation-read.service.js';
import {
  ModerationQueueQueryDto,
  bounds,
} from './dto/moderation-queue-query.dto.js';

it.each([
  'detail',
  'versions',
  'neighbors',
  'history',
  'overview',
  'dashboard',
  'companies',
  'employer',
] as const)('restricts %s to staff', (method) => {
  const guard = new RolesGuard(new Reflector());
  for (const role of Object.values(UserRole)) {
    const run = () =>
      guard.canActivate(
        new ExecutionContextHost(
          [{ user: { role } }],
          ModerationReadController,
          ModerationReadController.prototype[method],
        ),
      );
    if (role === 'ADMIN' || role === 'MODERATOR') expect(run()).toBe(true);
    else expect(run).toThrow('Forbidden');
  }
});
it('validates pagination, filters and business dates', async () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
  const parse = (input: unknown) =>
    pipe.transform(input, { type: 'query', metatype: ModerationQueueQueryDto });
  expect(await parse({ scope: 'all', page: '2' })).toMatchObject({
    page: 2,
    limit: 20,
  });
  for (const q of [
    { scope: 'unknown' },
    { limit: '51' },
    { page: '0' },
    { from: '2026-02-31' },
    { group: 'X' },
    { priority: 'high' },
  ])
    await expect(parse(q)).rejects.toMatchObject({ status: 400 });
  expect(bounds({ from: '2026-12-01', to: '2026-12-01' })).toEqual({
    gte: new Date('2026-11-30T19:00Z'),
    lt: new Date('2026-12-01T19:00Z'),
  });
  expect(() => bounds({ from: '2026-11-02', to: '2026-11-01' })).toThrow();
});
const url = process.env.M02_TEST_DATABASE_URL;
it.skipIf(!url)(
  'keeps pages, counts, neighbors and snapshots consistent in PostgreSQL',
  async () => {
    if (
      !url ||
      !['127.0.0.1', 'localhost'].includes(new URL(url).hostname) ||
      !new URL(url).pathname.endsWith('_m02')
    )
      throw Error('Use an isolated local *_m02 database');
    const db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    const reads = new ModerationReadService(db as never);
    try {
      const u = await db.user.create({
        data: {
          email: randomUUID() + '@example.org',
          passwordHash: 'disabled',
          role: 'MODERATOR',
        },
      });
      const e = await db.employer.create({
        data: { legalName: 'Урал ' + randomUUID(), inn: String(Date.now()) },
      });
      const q = { page: 1, limit: 10, employerId: e.id, scope: 'all' as const };
      const ids: string[] = [];
      for (const [i, status] of (
        [
          'PENDING_MODERATION',
          'MODERATION',
          'REJECTED',
          'PUBLISHED',
          'DRAFT',
          'UNPUBLISHED',
        ] as const
      ).entries()) {
        const v = await db.vacancy.create({
          data: {
            employerId: e.id,
            createdById: u.id,
            title: 'Инженер ' + i,
            description: 'Описание',
            employmentType: 'SHIFT',
            locationRegion: 'OTHER',
            status,
          },
        });
        ids.push(v.id);
        if (i === 4) continue;
        const date = new Date(Date.UTC(2026, 1, i + 1));
        if (i === 1)
          await db.moderationRound.create({
            data: {
              vacancyId: v.id,
              number: 1,
              submittedAt: new Date('2026-01-01'),
              snapshot: { title: 'До' },
              finishedAt: new Date('2026-01-02'),
              outcome: 'REJECT',
            },
          });
        const r = await db.moderationRound.create({
          data: {
            vacancyId: v.id,
            number: i === 1 ? 2 : 1,
            submittedAt: date,
            snapshot: { title: v.title },
            ...(i >= 2
              ? {
                  finishedAt: date,
                  outcome: i === 2 ? 'RETURN_FOR_REVISION' : 'APPROVE',
                }
              : {}),
            notes: { create: { authorId: u.id, body: 'private' } },
          },
        });
        if (i === 3)
          await db.vacancyModerationAudit.create({
            data: {
              actorRole: 'MODERATOR',
              actorId: u.id,
              vacancyId: v.id,
              roundId: r.id,
              action: 'APPROVE',
              createdAt: date,
            },
          });
      }
      const list = await reads.list(q);
      expect(list.counts).toMatchObject({
        ALL: 5,
        FIRST: 1,
        REPEAT: 1,
        REVISION: 1,
        PUBLISHED: 1,
        UNPUBLISHED: 1,
      });
      expect(list.items.map((v) => v.id)).toEqual(
        ids.filter((_, i) => i !== 4),
      );
      expect(
        (await reads.list({ ...q, search: 'инженер', scope: 'queue' })).meta
          .total,
      ).toBe(2);
      expect(
        (await reads.list({ ...q, search: e.legalName, limit: 1, page: 2 }))
          .items[0].id,
      ).toBe(ids[1]);
      expect((await reads.list({ ...q, search: ids[1] })).meta.total).toBe(1);
      expect(
        (
          await reads.list({
            ...q,
            from: '2026-02-02',
            to: '2026-02-02',
            locationRegion: 'OTHER',
            employmentType: 'SHIFT',
          })
        ).meta.total,
      ).toBe(1);
      expect(await reads.list({ ...q, group: 'REVISION' })).toMatchObject({
        meta: { total: 1 },
        counts: { ALL: 5 },
      });
      expect((await reads.list({ ...q, page: 99 })).items).toEqual([]);
      expect(await reads.neighbors(ids[1], q)).toMatchObject({
        position: 2,
        total: 5,
        previousId: ids[0],
        nextAvailableId: ids[0],
        nextId: ids[2],
      });
      expect(
        await reads.neighbors(ids[1], { ...q, direction: 'desc' }),
      ).toMatchObject({ position: 1, previousId: null });
      await expect(reads.detail(ids[4], u.id)).rejects.toMatchObject({
        status: 404,
      });
      expect((await reads.detail(ids[1], u.id)).warnings).toBeNull();
      expect((await reads.detail(ids[1], u.id)).round?.notes).toHaveLength(1);
      expect(
        (await reads.detail(ids[1], randomUUID())).round?.notes,
      ).toHaveLength(0);
      expect(
        (await reads.versions(ids[1], { ...q, base: 1, target: 2 }))
          .changedFields,
      ).toEqual(['title']);
      await expect(
        reads.versions(ids[0], { ...q, base: 1, target: 2 }),
      ).rejects.toMatchObject({ status: 404 });
      expect(
        (await reads.companies({ ...q, search: e.inn })).items[0],
      ).toMatchObject({ id: e.id, active: 1, complaints: null });
      expect(await reads.employer(e.id)).not.toHaveProperty('dadataData');
      expect((await reads.employer(e.id)).previouslyRejected).toBe(1);
      expect(await reads.detail(ids[2], u.id)).toMatchObject({
        group: 'REVISION',
      });
      expect(await reads.detail(ids[3], u.id)).toMatchObject({
        lastDecision: { action: 'APPROVE' },
      });
      expect(
        (await reads.history({ ...q, actorId: u.id, action: 'APPROVE' })).meta
          .total,
      ).toBe(1);
      const result = await reads.overview({
        from: '2026-02-04',
        to: '2026-02-04',
      });
      expect(result.daily).toHaveLength(7);
      expect(result.decisions.APPROVE).toBeGreaterThan(0);
      expect((await reads.employer(e.id)).visible).toBe(list.counts.ALL);
      await db.vacancy.update({
        where: { id: ids[3] },
        data: { title: 'Новое название' },
      });
      const period = { from: '2026-02-03', to: '2026-02-05' };
      await db.vacancyModerationAudit.createMany({
        data: [
          {
            vacancyId: ids[2],
            actorId: u.id,
            actorRole: 'MODERATOR',
            action: 'RETURN_FOR_REVISION',
            createdAt: new Date('2026-02-04T19:00:00Z'),
          },
          {
            vacancyId: ids[2],
            actorId: u.id,
            actorRole: 'MODERATOR',
            action: 'REJECT',
            createdAt: new Date('2026-02-05T19:00:00Z'),
          },
          {
            vacancyId: ids[3],
            actorId: u.id,
            actorRole: 'MODERATOR',
            action: 'UNPUBLISH',
            createdAt: new Date('2026-02-05T18:59:59Z'),
          },
        ],
      });
      const dashboard = await reads.dashboard(period);
      const feed = await reads.history({
        ...period,
        reviewsOnly: 'true',
        page: 1,
        limit: 10,
      });
      expect(dashboard.daily.map((d) => d.day)).toEqual([
        '2026-02-03',
        '2026-02-04',
        '2026-02-05',
      ]);
      expect(dashboard.daily[0]).toMatchObject({
        published: 0,
        returned: 0,
        rejected: 0,
      });
      expect(dashboard.daily[2].returned).toBeGreaterThan(0);
      expect(
        dashboard.daily.reduce(
          (sum, d) => sum + d.published + d.returned + d.rejected,
          0,
        ),
      ).toEqual(feed.meta.total);
      expect(dashboard.recent).toEqual(feed.items.slice(0, 4));
      const mine = await reads.history({
        ...q,
        ...period,
        reviewsOnly: 'true',
      });
      expect(mine.items.map((item) => item.action)).toEqual([
        'RETURN_FOR_REVISION',
        'APPROVE',
      ]);
      expect(mine.items[1].vacancy.title).toBe('Инженер 3');
      expect((await reads.dashboard({})).daily).toHaveLength(7);
      expect(() =>
        reads.dashboard({ from: '2024-01-01', to: '2026-01-01' }),
      ).toThrow();
    } finally {
      await db.$disconnect();
    }
  },
  20000,
);

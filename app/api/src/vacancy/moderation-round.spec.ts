import { ModerationReadService } from './moderation-read.service.js';
import { checklist } from './dto/review-command.dto.js';
import { randomUUID } from 'node:crypto';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { expect, it, vi } from 'vitest';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { PrismaClient, UserRole } from '../generated/prisma/client.js';
import { ModerationController } from './moderation.controller.js';
import { VacancyService } from './vacancy.service.js';

it.each([
  'list',
  'start',
  'approve',
  'reject',
  'audit',
  'capabilities',
  'returnForRevision',
  'unpublish',
  'release',
  'renew',
  'checklist',
  'note',
  'quote',
  'resolve',
  'rules',
] as const)('protects moderation %s', (method) => {
  const guard = new RolesGuard(new Reflector());
  for (const role of Object.values(UserRole)) {
    const run = () =>
      guard.canActivate(
        new ExecutionContextHost(
          [{ user: { role } }],
          ModerationController,
          ModerationController.prototype[method],
        ),
      );
    if (role === 'MODERATOR' || role === 'ADMIN') expect(run()).toBe(true);
    else expect(run).toThrow('Forbidden');
  }
});
it('keeps rollout switches independent and disabled by default', () => {
  try {
    const c = new ModerationController({} as VacancyService, {} as never);
    vi.stubEnv('MODERATION_WORKSPACE_ENABLED', undefined);
    vi.stubEnv('MODERATION_DECISIONS_ENABLED', undefined);
    expect(c.capabilities()).toEqual({ workspace: false, decisions: false });
    vi.stubEnv('MODERATION_WORKSPACE_ENABLED', 'true');
    expect(c.capabilities()).toEqual({ workspace: true, decisions: false });
  } finally {
    vi.unstubAllEnvs();
  }
});

const url = process.env.M01_TEST_DATABASE_URL;
it.skipIf(!url)(
  'keeps each submission immutable across rejection, edit and approval',
  async () => {
    if (
      !url ||
      !['localhost', '127.0.0.1'].includes(new URL(url).hostname) ||
      !new URL(url).pathname.endsWith('_m01')
    )
      throw Error('Use a disposable local *_m01 database');
    const db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    const enqueue = vi.fn().mockResolvedValue(undefined);
    const svc = new VacancyService(db as never, { enqueue });
    try {
      const user = await db.user.create({
        data: {
          email: randomUUID() + '@example.org',
          passwordHash: 'disabled',
          role: 'EMPLOYER',
        },
      });
      const mod = await db.user.create({
        data: {
          email: randomUUID() + '@example.org',
          passwordHash: 'disabled',
          role: 'MODERATOR',
        },
      });
      const company = await db.employer.create({
        data: {
          legalName: 'Fixture',
          inn: String(Date.now()),
          members: { create: { userId: user.id } },
        },
      });
      const v = await db.vacancy.create({
        data: {
          employerId: company.id,
          createdById: user.id,
          title: 'Первый вариант',
          description: 'Описание. Требуется предоплата.',
          employmentType: 'SHIFT',
          locationRegion: 'OTHER',
          requirements: { create: { type: 'SKILL', name: 'SQL' } },
          certifications: { create: { type: 'NAKS' } },
        },
      });
      const owner = [user.id, user.role, company.id, v.id] as const;
      const reviewer = [mod.id, mod.role, v.id] as const;
      const token = async () => {
        const r = await db.moderationRound.findFirstOrThrow({
          where: { vacancyId: v.id, finishedAt: null },
        });
        return { requestId: randomUUID(), roundId: r.id, version: r.version };
      };
      const muted = await db.user.create({
        data: {
          email: randomUUID() + '@example.org',
          passwordHash: 'disabled',
          role: 'ADMIN',
          notificationPreferences: {
            create: {
              type: 'VACANCY_SUBMITTED',
              channel: 'IN_APP',
              enabled: false,
            },
          },
        },
      });
      await svc.submit(...owner);
      expect(enqueue.mock.calls[0][1].type).toBe('VACANCY_SUBMITTED');
      expect(enqueue.mock.calls[0][1].userIds).toContain(mod.id);
      expect(enqueue.mock.calls[0][1].userIds).not.toContain(muted.id);
      const reads = new ModerationReadService(db as never);
      const queue = await reads.list(
        { scope: 'all', employerId: company.id, page: 1, limit: 10 },
        mod.id,
      );
      expect(queue.items[0].warnings).toMatchObject([
        { type: 'FRAUD', field: 'description' },
      ]);
      expect(queue.items[0].warnings?.[0]).not.toHaveProperty('quote');
      expect((await reads.detail(v.id, mod.id)).warnings).toEqual(
        queue.items[0].warnings,
      );
      await expect(svc.getPublic(v.id)).rejects.toMatchObject({ status: 404 });
      await svc.startModeration(...reviewer, await token());
      enqueue.mockRejectedValueOnce(Error('rollback'));
      await expect(
        svc.reject(...reviewer, {
          ...(await token()),
          reasons: ['OTHER'],
          comment: 'Уточните описание',
        }),
      ).rejects.toThrow('rollback');
      expect(
        (await db.vacancy.findUniqueOrThrow({ where: { id: v.id } })).status,
      ).toBe('MODERATION');
      await svc.reject(...reviewer, {
        ...(await token()),
        reasons: ['OTHER'],
        comment: 'Уточните описание',
      });
      await svc.update(...owner, {
        title: 'Новая версия',
        description: 'Описание исправлено',
      });
      await svc.submit(...owner, 'Исправлено');
      expect(enqueue.mock.calls.at(-1)?.[1].userIds).not.toContain(muted.id);
      expect((await reads.detail(v.id, mod.id)).warnings).toEqual([]);
      await svc.startModeration(...reviewer, await token());
      await expect(
        svc.approve(...reviewer, await token()),
      ).rejects.toMatchObject({ status: 400 });
      await svc.editReview(mod.id, v.id, {
        op: 'checklist',
        data: { ...(await token()), answers: [...checklist] },
      });
      const decision = await token();
      const results = await Promise.allSettled([
        svc.approve(...reviewer, decision),
        svc.approve(...reviewer, { ...decision, requestId: randomUUID() }),
      ]);
      expect(results.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
      const where = { vacancyId: v.id };
      const rounds = await db.moderationRound.findMany({
        where,
        orderBy: { number: 'asc' },
      });
      expect(rounds).toHaveLength(2);
      expect(rounds[0]).toMatchObject({
        number: 1,
        outcome: 'REJECT',
        assignedToId: mod.id,
        snapshot: {
          title: 'Первый вариант',
          requirements: [{ name: 'SQL' }],
          certifications: [{ type: 'NAKS' }],
        },
      });
      expect(rounds[1]).toMatchObject({
        number: 2,
        employerReply: 'Исправлено',
        outcome: 'APPROVE',
        snapshot: { title: 'Новая версия' },
      });
      expect(rounds[1].snapshot).not.toHaveProperty('moderationComment');
      expect(await db.vacancyEdit.count({ where })).toBe(1);
      expect(
        await db.vacancyModerationAudit.count({
          where: { ...where, roundId: { not: null } },
        }),
      ).toBe(6);
      await expect(
        db.moderationRound.update({
          where: { id: rounds[0].id },
          data: { snapshot: {} },
        }),
      ).rejects.toThrow();
      expect(await svc.getPublic(v.id)).not.toHaveProperty('moderationRounds');
    } finally {
      await db.$disconnect();
    }
  },
  20000,
);

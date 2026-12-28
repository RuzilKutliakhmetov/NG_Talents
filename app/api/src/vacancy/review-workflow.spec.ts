import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '../generated/prisma/client.js';
import { checklist } from './dto/review-command.dto.js';
import { VacancyService } from './vacancy.service.js';
import { PublicEmployerController } from '../employer/public-employer.controller.js';
import { RecommendationsController } from '../candidate/recommendations.controller.js';
import { VacancyQueryDto } from './dto/vacancy-query.dto.js';
import { ApplicationService } from '../application/application.service.js';
import { CandidateService } from '../candidate/candidate.service.js';
import { ModerationReadService } from './moderation-read.service.js';

const url = process.env.M03_TEST_DATABASE_URL;
it.skipIf(!url)(
  'serializes competing reviews, preserves private notes and requires prior fixes',
  async () => {
    if (
      !url ||
      !['localhost', '127.0.0.1'].includes(new URL(url).hostname) ||
      !new URL(url).pathname.endsWith('_m03')
    )
      throw Error('Use an isolated local *_m03 database');
    const db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    const enqueue = vi.fn().mockResolvedValue(undefined);
    const svc = new VacancyService(db as never, { enqueue });
    const reads = new ModerationReadService(db as never);
    const create = (role: UserRole) =>
      db.user.create({
        data: {
          email: randomUUID() + '@example.org',
          passwordHash: 'disabled',
          role,
        },
      });
    try {
      const [a, b, admin, owner] = await Promise.all([
        create('MODERATOR'),
        create('MODERATOR'),
        create('ADMIN'),
        create('EMPLOYER'),
      ]);
      const company = await db.employer.create({
        data: {
          legalName: 'M3',
          verificationStatus: 'VERIFIED',
          inn: String(Date.now()),
          members: { create: { userId: owner.id } },
        },
      });
      const { id } = await db.vacancy.create({
        data: {
          title: 'Аналитик',
          description: 'Нужен опыт',
          createdById: owner.id,
          employerId: company.id,
          employmentType: 'SHIFT',
          locationRegion: 'OTHER',
        },
      });
      const employer = [owner.id, owner.role, company.id, id] as const;
      const round = () =>
        db.moderationRound.findFirstOrThrow({
          where: { vacancyId: id },
          orderBy: { number: 'desc' },
        });
      const stamp = async () => {
        const r = await round();
        return { roundId: r.id, version: r.version, requestId: randomUUID() };
      };
      await svc.submit(...employer);
      const start = await stamp();
      const race = await Promise.allSettled([
        svc.startModeration(a.id, a.role, id, start),
        svc.startModeration(b.id, b.role, id, {
          ...start,
          requestId: randomUUID(),
        }),
      ]);
      expect(race.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
      const first = (await round()).assignedToId === a.id ? a : b,
        second = first === a ? b : a;
      const current = await stamp();
      await svc.startModeration(first.id, first.role, id, current);
      expect((await round()).version).toBe(current.version);
      expect((await reads.detail(id, second.id)).availableActions).toEqual([]);
      const reassign = {
        ...current,
        assigneeId: second.id,
        comment: 'Передача смены',
      };
      await expect(
        svc.review(first.id, first.role, id, 'REASSIGN', reassign),
      ).rejects.toMatchObject({ status: 403 });
      await svc.review(admin.id, admin.role, id, 'REASSIGN', reassign);
      await expect(
        svc.editReview(first.id, id, { op: 'renew', data: current }),
      ).rejects.toMatchObject({ status: 409 });
      await svc.editReview(second.id, id, { op: 'renew', data: await stamp() });
      await db.moderationRound.update({
        where: { id: current.roundId },
        data: { leaseUntil: new Date(0) },
      });
      await expect(
        svc.review(second.id, second.role, id, 'RELEASE', await stamp()),
      ).rejects.toMatchObject({ status: 409 });
      await svc.startModeration(first.id, first.role, id, await stamp());
      await svc.review(first.id, first.role, id, 'RELEASE', await stamp());
      expect((await round()).assignedToId).toBeNull();
      await svc.startModeration(a.id, a.role, id, await stamp());
      const reviewer = [a.id, a.role, id] as const;
      const note = {
        ...(await stamp()),
        body: 'Личная заметка',
        noteVersion: 0,
      };
      await svc.editReview(a.id, id, { op: 'note', data: note });
      await expect(
        svc.editReview(a.id, id, { op: 'note', data: note }),
      ).rejects.toMatchObject({ status: 409 });
      expect((await reads.detail(id, b.id)).round?.notes).toEqual([]);
      const quote = {
        ...(await stamp()),
        field: 'description',
        startOffset: 6,
        endOffset: 10,
        quote: 'опыт',
        comment: 'Сколько лет?',
        visibleToEmployer: true,
      };
      await expect(
        svc.editReview(a.id, id, {
          op: 'quote',
          data: { ...quote, quote: 'ошибка' },
        }),
      ).rejects.toMatchObject({ status: 400 });
      await svc.editReview(a.id, id, { op: 'quote', data: quote });
      await svc.editReview(a.id, id, {
        op: 'quote',
        data: {
          ...quote,
          ...(await stamp()),
          comment: 'Внутреннее замечание',
          visibleToEmployer: false,
        },
      });
      await expect(
        svc.reject(...reviewer, { ...quote, reasons: ['OTHER'] }),
      ).rejects.toMatchObject({ status: 409 });
      const reason = {
        ...(await stamp()),
        reasons: ['DESCRIPTION'],
        comment: 'Уточните описание',
      };
      await expect(svc.reject(...reviewer, reason)).rejects.toMatchObject({
        status: 400,
      });
      vi.stubEnv('MODERATION_DECISIONS_ENABLED', 'false');
      await expect(
        svc.review(...reviewer, 'RETURN_FOR_REVISION', reason),
      ).rejects.toMatchObject({ status: 403 });
      vi.stubEnv('MODERATION_DECISIONS_ENABLED', 'true');
      await svc.review(...reviewer, 'RETURN_FOR_REVISION', reason);
      await svc.review(...reviewer, 'RETURN_FOR_REVISION', reason);
      expect(enqueue).toHaveBeenCalledTimes(2);
      const ownerView = await svc.getEmployer(...employer);
      expect(ownerView.createdBy).not.toHaveProperty('email');
      const feedback = ownerView.feedback;
      expect(feedback).toMatchObject({
        action: 'RETURN_FOR_REVISION',
        round: 1,
        reasons: [{ code: 'DESCRIPTION' }],
        issues: [{ quote: 'опыт', comment: 'Сколько лет?' }],
      });
      expect(JSON.stringify(feedback)).not.toContain(note.body);
      expect(JSON.stringify(feedback)).not.toContain('Внутреннее замечание');
      await expect(svc.getPublic(id)).rejects.toMatchObject({ status: 404 });
      expect((await round()).outcome).toBe('RETURN_FOR_REVISION');
      await svc.update(...employer, { description: 'Нужен опыт от года' });
      await svc.submit(...employer, 'Исправлено');
      await expect(
        svc.update(...employer, { description: 'Скрытая правка' }),
      ).rejects.toMatchObject({ status: 400 });
      await expect(svc.getPublic(id)).rejects.toMatchObject({ status: 404 });
      await svc.startModeration(...reviewer, await stamp());
      await svc.editReview(a.id, id, {
        op: 'checklist',
        data: { ...(await stamp()), answers: [...checklist] },
      });
      const issue = (await reads.detail(id, a.id)).previousIssues[0];
      await expect(
        svc.approve(...reviewer, await stamp()),
      ).rejects.toMatchObject({ status: 400 });
      await expect(
        svc.editReview(a.id, id, {
          op: 'resolve',
          issueId: randomUUID(),
          data: { ...(await stamp()), resolved: true },
        }),
      ).rejects.toMatchObject({ status: 400 });
      await svc.editReview(a.id, id, {
        op: 'resolve',
        issueId: issue.id,
        data: { ...(await stamp()), resolved: true },
      });
      await svc.editReview(a.id, id, {
        op: 'quote',
        data: {
          ...quote,
          ...(await stamp()),
          comment: 'Уточните специализацию',
        },
      });
      await svc.review(...reviewer, 'RETURN_FOR_REVISION', {
        ...reason,
        ...(await stamp()),
      });
      expect((await svc.getEmployer(...employer)).feedback?.issues).toEqual([
        {
          field: 'description',
          quote: 'опыт',
          comment: 'Уточните специализацию',
        },
      ]);
      await svc.update(...employer, {
        description: 'Нужен опыт аналитика от года',
        salaryMin: 100000,
      });
      await svc.submit(...employer, 'Добавили специализацию');
      await expect(svc.getPublic(id)).rejects.toMatchObject({ status: 404 });
      const rounds = await db.moderationRound.findMany({
        where: { vacancyId: id },
        orderBy: { number: 'asc' },
      });
      expect(rounds).toHaveLength(3);
      expect(rounds[0].snapshot).toMatchObject({ description: 'Нужен опыт' });
      expect(rounds[1]).toMatchObject({
        employerReply: 'Исправлено',
        snapshot: { description: 'Нужен опыт от года' },
      });
      expect(rounds[2]).toMatchObject({
        number: 3,
        assignedToId: null,
        answers: {},
        employerReply: 'Добавили специализацию',
      });
      await svc.startModeration(...reviewer, await stamp());
      const before = await round();
      await reads.versions(id, { page: 1, limit: 20, base: 1, target: 2 });
      expect(await round()).toEqual(before);
      await svc.editReview(a.id, id, {
        op: 'checklist',
        data: { ...(await stamp()), answers: [...checklist] },
      });
      const last = (await reads.detail(id, a.id)).previousIssues[0];
      await svc.editReview(a.id, id, {
        op: 'resolve',
        issueId: last.id,
        data: { ...(await stamp()), resolved: false },
      });
      await expect(
        svc.approve(...reviewer, await stamp()),
      ).rejects.toMatchObject({ status: 400 });
      await svc.editReview(a.id, id, {
        op: 'resolve',
        issueId: last.id,
        data: { ...(await stamp()), resolved: true },
      });
      const decision = await stamp();
      const [published] = await Promise.all([
        svc.approve(...reviewer, decision),
        svc.approve(...reviewer, decision),
      ]);
      expect(enqueue).toHaveBeenCalledTimes(6);
      const events = enqueue.mock.calls.map((call) => call[1]);
      expect(new Set(events.map((e) => e.eventKey)).size).toBe(6);
      expect(
        events.filter((e) => e.data.href === '/moderator/vacancies/' + id),
      ).toHaveLength(3);
      expect(JSON.stringify(events)).not.toContain(note.body);
      expect(
        await db.vacancyModerationAudit.count({
          where: { vacancyId: id, action: 'APPROVE' },
        }),
      ).toBe(1);
      const removal = {
        requestId: randomUUID(),
        updatedAt: published.updatedAt.toISOString(),
        reasons: ['RULES'],
        comment: 'Нарушение правил',
      };
      await expect(
        svc.review(...reviewer, 'UNPUBLISH', {
          ...removal,
          updatedAt: new Date(0).toISOString(),
        }),
      ).rejects.toMatchObject({ status: 409 });
      const candidate = await create('CANDIDATE');
      const candidates = new CandidateService(db as never);
      const applications = new ApplicationService(db as never, {
        enqueue: vi.fn(),
      });
      await candidates.addFavorite(candidate.id, id);
      await candidates.recordVacancyView(candidate.id, id);
      const applied = await applications.createApplication(
        candidate.id,
        candidate.role,
        { vacancyId: id },
      );
      const notice = {
        userId: candidate.id,
        eventKey: randomUUID(),
        type: 'VACANCY_SUBSCRIPTION' as const,
        title: 'vacancy',
        message: 'old',
        data: { entityId: id, entityType: 'vacancy' },
      };
      await db.notificationOutbox.create({ data: notice });
      await db.notification.create({
        data: { ...notice, channel: 'IN_APP', status: 'SENT' },
      });
      // Pause application creation after its initial visibility check. Withdrawal
      // must win before the insert even though the candidate saw a published row.
      const late = await create('CANDIDATE');
      const profile = await db.candidateProfile.create({
        data: { userId: late.id },
      });
      await db.resume.create({
        data: {
          userId: late.id,
          candidateProfileId: profile.id,
          title: 'Аналитик',
        },
      });
      const ranking = new RecommendationsController(db as never);
      const companyPage = new PublicEmployerController(db as never);
      expect((await ranking.detail({ sub: late.id }, {}, id)).id).toBe(id);
      expect((await companyPage.get(company.id)).vacanciesCount).toBe(1);
      let begin!: () => void, resumeInsert!: () => void;
      const reached = new Promise<void>((resolve) => {
        begin = resolve;
      });
      const resume = new Promise<void>((resolve) => {
        resumeInsert = resolve;
      });
      const delayed = new ApplicationService(
        {
          vacancy: db.vacancy,
          user: db.user,
          $transaction: async (
            callback: Parameters<typeof db.$transaction>[0],
          ) => {
            begin();
            await resume;
            return db.$transaction(callback);
          },
        } as never,
        { enqueue: vi.fn() },
      );
      const pending = delayed.createApplication(late.id, late.role, {
        vacancyId: id,
      });
      await reached;
      const removed = await svc.review(...reviewer, 'UNPUBLISH', removal);
      resumeInsert();
      await expect(pending).rejects.toMatchObject({ status: 400 });
      expect(
        await db.application.count({
          where: { candidateId: late.id, vacancyId: id },
        }),
      ).toBe(0);
      await svc.review(...reviewer, 'UNPUBLISH', removal);
      expect(
        (
          await db.notification.findUniqueOrThrow({
            where: { eventKey: notice.eventKey },
          })
        ).data,
      ).toEqual({ available: false });
      expect(
        (
          await db.notificationOutbox.findUniqueOrThrow({
            where: { eventKey: notice.eventKey },
          })
        ).processedAt,
      ).not.toBeNull();
      expect(
        (await candidates.listVacancyHistory(candidate.id))[0].vacancy,
      ).toMatchObject({ available: false });
      expect(
        (await candidates.listFavorites(candidate.id))[0].vacancy,
      ).not.toHaveProperty('description');
      expect(
        (await applications.getCandidateApplication(candidate.id, applied.id))
          .vacancy,
      ).not.toHaveProperty('moderationComment');
      expect(
        await db.conversation.count({ where: { applicationId: applied.id } }),
      ).toBe(1);
      await expect(
        applications.createApplication(candidate.id, candidate.role, {
          vacancyId: id,
        }),
      ).rejects.toMatchObject({ status: 400 });
      const ownerRecord = await svc.getEmployer(...employer);
      expect((await companyPage.get(company.id)).vacanciesCount).toBe(0);
      expect((await svc.highlights()).items.map((x) => x.id)).not.toContain(id);
      const search = new VacancyQueryDto();
      search.title = ownerRecord.title;
      search.status = 'UNPUBLISHED';
      expect(
        (await svc.listPublic(search)).items.map((x) => x.id),
      ).not.toContain(id);
      expect(
        (await ranking.list({ sub: late.id }, {})).items.map((x) => x.id),
      ).not.toContain(id);
      await expect(
        ranking.detail({ sub: late.id }, {}, id),
      ).rejects.toMatchObject({ status: 404 });
      expect(ownerRecord.feedback).toMatchObject({
        action: 'UNPUBLISH',
        comment: removal.comment,
      });
      expect(ownerRecord.publishedAt).not.toBeNull();
      await expect(svc.resume(...employer)).rejects.toMatchObject({
        status: 400,
      });
      await expect(svc.submit(...employer)).rejects.toMatchObject({
        status: 400,
      });
      await expect(svc.getPublic(id)).rejects.toMatchObject({ status: 404 });
      expect(enqueue).toHaveBeenCalledTimes(7);
      const correction = {
        ...removal,
        requestId: randomUUID(),
        updatedAt: removed.updatedAt.toISOString(),
        reasons: ['DESCRIPTION'],
      };
      await svc.review(...reviewer, 'RETURN_FOR_REVISION', correction);
      expect((await reads.detail(id, a.id)).group).toBe('REVISION');
      expect(
        (
          await reads.list({
            page: 1,
            limit: 10,
            scope: 'all',
            group: 'REVISION',
            search: id,
          })
        ).meta.total,
      ).toBe(1);
      expect((await round()).outcome).toBe('APPROVE');
      await svc.update(...employer, { description: 'Исправленная версия' });
      await svc.submit(...employer, 'Исправлено после снятия');
      await expect(svc.getPublic(id)).rejects.toMatchObject({ status: 404 });
      expect((await round()).number).toBe(4);
      expect(
        await db.vacancyModerationAudit.count({
          where: { vacancyId: id, action: 'UNPUBLISH' },
        }),
      ).toBe(1);
      for (const action of ['pause', 'close'] as const) {
        const job = await db.vacancy.create({
          data: {
            employerId: company.id,
            createdById: owner.id,
            title: action,
            description: 'Race',
            employmentType: 'SHIFT',
            locationRegion: 'OTHER',
            status: 'PUBLISHED',
            publishedAt: new Date(),
          },
        });
        const outcomes = await Promise.allSettled([
          svc.review(a.id, a.role, job.id, 'UNPUBLISH', {
            ...removal,
            updatedAt: job.updatedAt.toISOString(),
            requestId: randomUUID(),
          }),
          svc[action](owner.id, owner.role, company.id, job.id),
        ]);
        expect(outcomes.filter((x) => x.status === 'fulfilled')).toHaveLength(
          1,
        );
        const winner = (
          await db.vacancy.findUniqueOrThrow({ where: { id: job.id } })
        ).status;
        expect(winner).toBe(
          outcomes[0].status === 'fulfilled'
            ? 'UNPUBLISHED'
            : action === 'pause'
              ? 'PAUSED'
              : 'CLOSED',
        );
        expect(
          await db.vacancyModerationAudit.count({
            where: { vacancyId: job.id, action: 'UNPUBLISH' },
          }),
        ).toBe(winner === 'UNPUBLISHED' ? 1 : 0);
      }
    } finally {
      vi.unstubAllEnvs();
      await db.$disconnect();
    }
  },
  30000,
);

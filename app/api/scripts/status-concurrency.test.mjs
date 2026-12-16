// Run after npm run build and prisma migrate deploy on a disposable, empty database.
import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { ApplicationService } from '../dist/application/application.service.js';
import { VacancyService } from '../dist/vacancy/vacancy.service.js';
import { NotificationsService } from '../dist/notifications/notifications.service.js';

const connectionString = process.env.STATUS_TEST_DATABASE_URL;
const url = new URL(connectionString);
assert.equal(url.hostname, '127.0.0.1');
assert.equal(url.pathname, '/ng_status_test');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
after(() => db.$disconnect());
assert.equal(await db.user.count(), 0, 'Use an empty test database');

const createUser = (role) =>
  db.user.create({
    data: {
      email: randomUUID() + '@example.test',
      passwordHash: 'unused',
      role,
      ...(role === 'CANDIDATE' ? { candidateProfile: { create: {} } } : {}),
    },
  });
const [candidate, hr, other, mod1, mod2] = await Promise.all(
  ['CANDIDATE', 'EMPLOYER', 'EMPLOYER', 'MODERATOR', 'MODERATOR'].map(
    createUser,
  ),
);
const company = await db.employer.create({
  data: {
    inn: '1234567890',
    legalName: 'Test',
    members: {
      create: [hr, other].map((user) => ({
        userId: user.id,
        memberRole: 'HR',
      })),
    },
  },
});
const vacancy = (status) =>
  db.vacancy.create({
    data: {
      status,
      employerId: company.id,
      createdById: hr.id,
      title: 'Test',
      description: 'Test',
      employmentType: 'SHIFT',
      locationRegion: 'OTHER',
    },
  });
const args = [hr.id, 'EMPLOYER', company.id];
const notifications = new NotificationsService(db);
const applications = new ApplicationService(db, notifications);
const vacancies = new VacancyService(db, notifications);

// Commit the competing request between the first request's read and write.
function interleave(model, competing) {
  let fired = false;
  return db.$extends({
    query: {
      [model]: {
        async update({ args, query }) {
          if (!fired) {
            fired = true;
            await competing();
          }
          return query(args);
        },
      },
    },
  });
}
function conflict(code) {
  return (error) =>
    error.getStatus?.() === 409 && error.getResponse().code === code;
}

for (const scenario of ['withdraw', 'second recruiter', 'double view']) {
  test(scenario, async () => {
    const job = await vacancy('PUBLISHED');
    const { id } = await db.application.create({
      data: { vacancyId: job.id, candidateId: candidate.id },
    });
    const before = await db.notificationOutbox.count();
    const competing = () =>
      scenario === 'withdraw'
        ? applications.withdrawApplication(candidate.id, 'CANDIDATE', id)
        : scenario === 'double view'
          ? applications.markViewed(...args, id)
          : applications.changeApplicationStatus(
              other.id,
              'EMPLOYER',
              company.id,
              id,
              { status: 'IN_REVIEW' },
            );
    const slow = new ApplicationService(
      interleave('application', competing),
      notifications,
    );
    const operation =
      scenario === 'second recruiter'
        ? slow.changeApplicationStatus(...args, id, { status: 'VIEWED' })
        : slow.markViewed(...args, id);
    await assert.rejects(operation, conflict('APPLICATION_STATUS_CONFLICT'));
    const row = await db.application.findUniqueOrThrow({
      where: { id },
      include: { statusHistory: true },
    });
    const expected =
      scenario === 'withdraw'
        ? 'WITHDRAWN'
        : scenario === 'double view'
          ? 'VIEWED'
          : 'IN_REVIEW';
    assert.equal(row.status, expected);
    assert.deepEqual(
      row.statusHistory.map((h) => [h.fromStatus, h.toStatus]),
      [['NEW', expected]],
    );
    assert.equal(
      (await db.notificationOutbox.count()) - before,
      scenario === 'withdraw' ? 0 : 1,
    );
  });
}

test('two moderation decisions produce one audit and one event per recipient', async () => {
  const { id } = await vacancy('MODERATION');
  const before = await db.notificationOutbox.count();
  const slow = new VacancyService(
    interleave('vacancy', () =>
      vacancies.reject(mod2.id, 'MODERATOR', id, { comment: 'Revise' }),
    ),
    notifications,
  );
  await assert.rejects(
    slow.approve(mod1.id, 'MODERATOR', id),
    conflict('VACANCY_STATUS_CONFLICT'),
  );
  assert.equal(
    (await db.vacancy.findUniqueOrThrow({ where: { id } })).status,
    'REJECTED',
  );
  const audit = await db.vacancyModerationAudit.findMany({
    where: { vacancyId: id },
  });
  assert.deepEqual(
    audit.map((a) => [a.fromStatus, a.toStatus]),
    [['MODERATION', 'REJECTED']],
  );
  assert.equal((await db.notificationOutbox.count()) - before, 2);
});

test('archive cannot overwrite a concurrent pause', async () => {
  const { id } = await vacancy('PUBLISHED');
  const slow = new VacancyService(
    interleave('vacancy', () => vacancies.pause(...args, id)),
    notifications,
  );
  await assert.rejects(
    slow.remove(...args, id),
    conflict('VACANCY_STATUS_CONFLICT'),
  );
  assert.equal(
    (await db.vacancy.findUniqueOrThrow({ where: { id } })).status,
    'PAUSED',
  );
  const archived = await vacancies.remove(...args, id);
  assert.equal(archived.status, 'ARCHIVED');
  assert.ok(archived.closedAt);
});

test('late withdrawal cannot overwrite hiring', async () => {
  const job = await vacancy('PUBLISHED');
  const { id } = await db.application.create({
    data: { vacancyId: job.id, candidateId: candidate.id, status: 'OFFER' },
  });
  const slow = new ApplicationService(
    interleave('application', () =>
      applications.changeApplicationStatus(...args, id, { status: 'HIRED' }),
    ),
    notifications,
  );
  await assert.rejects(
    slow.withdrawApplication(candidate.id, 'CANDIDATE', id),
    conflict('APPLICATION_STATUS_CONFLICT'),
  );
  const row = await db.application.findUniqueOrThrow({
    where: { id },
    include: { statusHistory: true },
  });
  assert.equal(row.status, 'HIRED');
  assert.deepEqual(
    row.statusHistory.map((h) => h.toStatus),
    ['HIRED'],
  );
});

test('resubmitting twice writes only one audit', async () => {
  const { id } = await vacancy('REJECTED');
  const slow = new VacancyService(
    interleave('vacancy', () => vacancies.submit(...args, id)),
    notifications,
  );
  await assert.rejects(
    slow.submit(...args, id),
    conflict('VACANCY_STATUS_CONFLICT'),
  );
  const audit = await db.vacancyModerationAudit.findMany({
    where: { vacancyId: id },
  });
  assert.deepEqual(
    audit.map((a) => a.action),
    ['RESUBMIT'],
  );
});

test('moderation cannot publish an intervening edit with unchanged status', async () => {
  const { id } = await vacancy('MODERATION');
  const before = await db.notificationOutbox.count();
  const slow = new VacancyService(
    interleave('vacancy', () =>
      vacancies.update(...args, id, { description: 'New description' }),
    ),
    notifications,
  );
  await assert.rejects(
    slow.approve(mod1.id, 'MODERATOR', id),
    conflict('VACANCY_STATUS_CONFLICT'),
  );
  const row = await db.vacancy.findUniqueOrThrow({ where: { id } });
  assert.equal(row.description, 'New description');
  assert.equal(row.status, 'MODERATION');
  assert.equal(
    await db.vacancyModerationAudit.count({ where: { vacancyId: id } }),
    0,
  );
  assert.equal(await db.notificationOutbox.count(), before);
});

test('simultaneous POSTs and later retry create one application and one event per recipient', async () => {
  const { Test } = await import('@nestjs/testing');
  const { default: request } = await import('supertest');
  const { ApplicationController } =
    await import('../dist/application/application.controller.js');
  const { HttpExceptionFilter } =
    await import('../dist/common/filters/http-exception.filter.js');
  const { id: vacancyId } = await vacancy('PUBLISHED');
  const before = await db.notificationOutbox.count();
  // Hold both transactions just before INSERT to reproduce the same race on every run.
  let arrivals = 0;
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const synchronized = db.$extends({
    query: {
      application: {
        async $allOperations({ operation, args, query }) {
          if (operation === 'create' || operation === 'createManyAndReturn') {
            if (++arrivals === 2) release();
            await gate;
          }
          return query(args);
        },
      },
    },
  });
  const module = await Test.createTestingModule({
    controllers: [ApplicationController],
    providers: [
      {
        provide: ApplicationService,
        useValue: new ApplicationService(synchronized, notifications),
      },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.use((req, _res, next) => {
    req.user = { sub: candidate.id, role: 'CANDIDATE' };
    next();
  });
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  try {
    const post = (coverLetter) =>
      request(app.getHttpServer())
        .post('/applications')
        .send({ vacancyId, coverLetter })
        .timeout(8000);
    const results = await Promise.all([post('first'), post('second')]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    const winner = results.find((r) => r.status === 201).body;
    const duplicate = results.find((r) => r.status === 409);
    assert.equal(duplicate.body.code, 'APPLICATION_ALREADY_EXISTS');
    const retry = await post('retry');
    assert.equal(retry.status, 409);
    assert.equal(retry.body.code, duplicate.body.code);
    const rows = await db.application.findMany({
      where: { vacancyId, candidateId: candidate.id },
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, winner.id);
    assert.equal(rows[0].coverLetter, winner.coverLetter);
    assert.equal(
      await db.conversation.count({ where: { applicationId: winner.id } }),
      1,
    );
    assert.equal(
      await db.applicationStatusHistory.count({
        where: { applicationId: winner.id },
      }),
      1,
    );
    assert.equal((await db.notificationOutbox.count()) - before, 2);
    const events = await db.notificationOutbox.findMany({
      where: {
        eventKey: { startsWith: 'application-created:' + winner.id + ':' },
      },
    });
    assert.deepEqual(
      events.map((e) => e.userId).sort(),
      [hr.id, other.id].sort(),
    );
  } finally {
    await app.close();
  }
});

test('uniqueness applies to the pair and survives withdrawal', async () => {
  const job = await vacancy('PUBLISHED');
  const second = await vacancy('PUBLISHED');
  const another = await createUser('CANDIDATE');
  const apply = (user, job) =>
    applications.createApplication(user.id, 'CANDIDATE', { vacancyId: job.id });
  const first = await apply(candidate, job);
  await applications.withdrawApplication(candidate.id, 'CANDIDATE', first.id);
  await assert.rejects(
    apply(candidate, job),
    conflict('APPLICATION_ALREADY_EXISTS'),
  );
  await apply(another, job);
  await apply(candidate, second);
  assert.equal(await db.application.count({ where: { vacancyId: job.id } }), 2);
  assert.equal(
    await db.application.count({ where: { vacancyId: second.id } }),
    1,
  );
});

async function withApplicationHttp(run) {
  const { Test } = await import('@nestjs/testing');
  const { Reflector } = await import('@nestjs/core');
  const { ValidationPipe } = await import('@nestjs/common');
  const { default: request } = await import('supertest');
  const { ApplicationController } =
    await import('../dist/application/application.controller.js');
  const { EmployerApplicationController } =
    await import('../dist/application/employer-application.controller.js');
  const { RolesGuard } = await import('../dist/common/guards/roles.guard.js');
  const { HttpExceptionFilter } =
    await import('../dist/common/filters/http-exception.filter.js');
  const module = await Test.createTestingModule({
    controllers: [ApplicationController, EmployerApplicationController],
    providers: [{ provide: ApplicationService, useValue: applications }],
  }).compile();
  const app = module.createNestApplication();
  const session = { actor: hr };
  app.use((req, _res, next) => {
    req.user = { sub: session.actor.id, role: session.actor.role };
    next();
  });
  app.useGlobalGuards(new RolesGuard(app.get(Reflector)));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  try {
    const job = await vacancy('PUBLISHED');
    const { id } = await db.application.create({
      data: { vacancyId: job.id, candidateId: candidate.id },
    });
    const base = '/employer/' + company.id + '/applications/' + id;
    const http = request(app.getHttpServer());

    await run({ http, base, id, session });
  } finally {
    await app.close();
  }
}

test('internal comment validation preserves saved text until explicit clearing', () =>
  withApplicationHttp(async ({ http, base, id, session }) => {
    const patch = (body) => http.patch(base + '/comment').send(body);
    const stored = async () =>
      (await db.application.findUniqueOrThrow({ where: { id } }))
        .employerComment;
    const before = await db.notificationOutbox.count();
    await patch({ comment: '  original  ' }).expect(200);
    assert.equal(await stored(), 'original');
    for (const body of [
      {},
      { comment: null },
      { comment: 5 },
      { comment: true },
      { comment: [] },
      { comment: {} },
      { comment: '   ' },
      { comment: '\t\n' },
      { comment: 'a\0b' },
      { comment: 'a'.repeat(1001) },
      { comment: 'ok', extra: true },
    ]) {
      await patch(body).expect(400);
      assert.equal(await stored(), 'original');
    }
    await http.patch(base + '/comment').expect(400);
    assert.equal(await stored(), 'original');
    const limit = String.fromCodePoint(0x1f642).repeat(1000);
    await patch({ comment: limit }).expect(200);
    await patch({ comment: limit + 'x' }).expect(400);
    assert.equal(await stored(), limit);
    session.actor = candidate;
    await patch({ comment: '' }).expect(403);
    const detail = await http.get('/applications/' + id).expect(200);
    assert.ok(!Object.hasOwn(detail.body, 'employerComment'));
    session.actor = await createUser('EMPLOYER');
    await patch({ comment: '' }).expect(403);
    assert.equal(await stored(), limit);
    session.actor = hr;
    await patch({ comment: '' }).expect(200);
    assert.equal(await stored(), null);
    assert.equal(
      await db.applicationStatusHistory.count({ where: { applicationId: id } }),
      0,
    );
    assert.equal(await db.notificationOutbox.count(), before);
  }));

test('role boundaries for application status changes', () =>
  withApplicationHttp(async ({ http, base, id, session }) => {
    const change = (status) => http.post(base + '/status').send({ status });
    const withdraw = () => http.post('/applications/' + id + '/withdraw');
    const before = await db.notificationOutbox.count();
    await change('WITHDRAWN').expect(400);
    await change('HIRED').expect(400);
    await withdraw().expect(403);
    for (session.actor of [
      candidate,
      mod1,
      await createUser('ADMIN'),
      await createUser('EMPLOYER'),
    ]) {
      await change('VIEWED').expect(403);
      await http.post(base + '/view').expect(403);
    }
    session.actor = await createUser('CANDIDATE');
    await withdraw().expect(403);
    assert.equal(
      await db.applicationStatusHistory.count({ where: { applicationId: id } }),
      0,
    );
    assert.equal(await db.notificationOutbox.count(), before);
    session.actor = hr;
    for (const [memberRole, target] of [
      ['OWNER', 'VIEWED'],
      ['ADMIN', 'IN_REVIEW'],
      ['HR', 'INTERVIEW'],
      ['RECRUITER', 'OFFER'],
    ]) {
      await db.employerMember.update({
        where: {
          employerId_userId: {
            employerId: company.id,
            userId: session.actor.id,
          },
        },
        data: { memberRole },
      });
      const detail = await http.get(base).expect(200);
      assert.ok(detail.body.allowedStatuses.includes(target));
      assert.ok(!detail.body.allowedStatuses.includes('WITHDRAWN'));
      await change(target).expect(201);
    }
    session.actor = candidate;
    assert.equal(
      (await http.get('/applications/' + id).expect(200)).body.canWithdraw,
      true,
    );
    const result = await withdraw().expect(201);
    assert.equal(result.body.status, 'WITHDRAWN');
    assert.equal(result.body.canWithdraw, false);
    await withdraw().expect(400);
    session.actor = hr;
    await change('HIRED').expect(400);
    assert.deepEqual(
      (await http.get(base).expect(200)).body.allowedStatuses,
      [],
    );
    assert.equal(
      await db.applicationStatusHistory.count({ where: { applicationId: id } }),
      5,
    );
    assert.equal((await db.notificationOutbox.count()) - before, 4);
  }));

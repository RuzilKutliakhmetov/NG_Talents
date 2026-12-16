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
        ? applications.withdrawApplication(candidate.id, id)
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
    slow.withdrawApplication(candidate.id, id),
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

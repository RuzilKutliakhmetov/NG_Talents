import { checklist } from './dto/review-command.dto.js';
const stamp = { requestId: 'req', roundId: 'round-id', version: 1 };
import type { NotificationsService } from '../notifications/notifications.service.js';
import { describe, expect, it, vi } from 'vitest';
import {
  EmployerMemberRole,
  NotificationType,
  VacancyModerationAction,
  UserRole,
  VacancyStatus,
} from '../generated/prisma/client.js';
import { VacancyService } from './vacancy.service.js';

const baseDto = {
  title: 'Оператор установки',
  description: 'Работа на производстве',
  employmentType: 'SHIFT' as const,
  locationRegion: 'BASHKORTOSTAN' as const,
  requirementsList: [{ text: 'Опыт работы от 3 лет', isRequired: true }],
  certifications: [{ type: 'NAKS' as const, name: 'НАКС' }],
};

function employerMemberMock() {
  return {
    findUnique: vi
      .fn()
      .mockResolvedValue({ memberRole: EmployerMemberRole.OWNER }),
  };
}

function notificationsMock() {
  return {
    enqueue: vi
      .fn<NotificationsService['enqueue']>()
      .mockResolvedValue(undefined),
  };
}

describe('VacancyService', () => {
  it.each(Object.values(VacancyStatus))(
    'rejects disallowed actions from %s',
    async (status) => {
      const prisma = moderationTransactionMock(status, VacancyStatus.DRAFT);
      const svc = new VacancyService(prisma as never, notificationsMock());
      const employer = [
        'owner',
        UserRole.EMPLOYER,
        'company',
        'vacancy-id',
      ] as const;
      const reviewer = ['staff', UserRole.MODERATOR, 'vacancy-id'] as const;
      const matrix: [VacancyStatus[], () => Promise<unknown>][] = [
        [['DRAFT', 'REJECTED'], () => svc.submit(...employer)],
        [['PUBLISHED'], () => svc.pause(...employer)],
        [['PAUSED'], () => svc.resume(...employer)],
        [['PUBLISHED', 'PAUSED'], () => svc.close(...employer)],
        [['CLOSED'], () => svc.archive(...employer)],
        [['PENDING_MODERATION'], () => svc.startModeration(...reviewer, stamp)],
        [['MODERATION'], () => svc.approve(...reviewer, stamp)],
        [
          ['MODERATION'],
          () =>
            svc.reject(...reviewer, {
              ...stamp,
              reasons: ['OTHER'],
              comment: 'Reason',
            }),
        ],
      ];
      for (const [allowed, run] of matrix) {
        if (!allowed.includes(status))
          await expect(run()).rejects.toMatchObject({
            response: {
              code: expect.stringMatching(
                /^(VACANCY_INVALID_STATUS_TRANSITION|MODERATION_CONFLICT)$/,
              ),
            },
          });
      }
      expect(prisma.tx.vacancy.update).not.toHaveBeenCalled();
    },
  );

  it.each([
    VacancyStatus.PENDING_MODERATION,
    VacancyStatus.MODERATION,
    VacancyStatus.PUBLISHED,
    VacancyStatus.PAUSED,
    VacancyStatus.CLOSED,
    VacancyStatus.ARCHIVED,
    VacancyStatus.UNPUBLISHED,
  ])('blocks employer edits before any writes in %s', async (status) => {
    const prisma = {
      employerMember: employerMemberMock(),
      vacancy: { findFirst: vi.fn().mockResolvedValue({ status }) },
      $transaction: vi.fn(),
    };
    const service = new VacancyService(prisma as never, notificationsMock());
    await expect(
      service.update('user', UserRole.EMPLOYER, 'company', 'vacancy', {
        title: 'Updated title',
        requirementsList: [],
      }),
    ).rejects.toMatchObject({
      response: { code: 'VACANCY_EDIT_NOT_ALLOWED' },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  function moderationTransactionMock(
    current: VacancyStatus,
    next: VacancyStatus,
  ) {
    const tx = {
      $queryRaw: vi.fn(),
      moderationIssue: { count: vi.fn().mockResolvedValue(0) },
      user: { findMany: vi.fn().mockResolvedValue([{id:'moderator-id'}]) },
      subscription: { findMany: vi.fn().mockResolvedValue([]) },
      vacancy: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'vacancy-id', status: current }),
        update: vi.fn().mockResolvedValue({
          id: 'vacancy-id',
          status: next,
          requirements: [],
          certifications: [],
        }),
      },
      moderationRound: {
        findFirst: vi
          .fn()
          .mockResolvedValue({
            id: 'round-id',
            number: 1,
            version: 1,
            assignedToId: current === 'MODERATION' ? 'moderator-id' : null,
            leaseUntil: new Date(Date.now() + 60000),
            answers: [...checklist],
            checklistVersion: 1,
          }),
        create: vi.fn().mockResolvedValue({ id: 'round-id' }),
        update: vi.fn(),
      },
      vacancyModerationAudit: {
        findUnique: vi.fn(),
        create: vi.fn().mockResolvedValue({ id: 'audit-id' }),
      },
    };
    return {
      employerMember: employerMemberMock(),
      vacancy: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'vacancy-id', status: current }),
        findFirst: vi
          .fn()
          .mockResolvedValue({ id: 'vacancy-id', status: current }),
      },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
      tx,
    };
  }

  it('creates a vacancy with requirements and certifications transactionally', async () => {
    const created = { id: 'vacancy-id', status: VacancyStatus.DRAFT };
    const tx = {
      vacancy: { create: vi.fn().mockResolvedValue(created) },
    };
    const prisma = {
      employerMember: employerMemberMock(),
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const service = new VacancyService(prisma as never, notificationsMock());

    const result = await service.create(
      'user-id',
      UserRole.EMPLOYER,
      'employer-id',
      baseDto,
    );

    expect(result).toEqual(created);
    expect(tx.vacancy.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          employer: { connect: { id: 'employer-id' } },
          createdBy: { connect: { id: 'user-id' } },
          requirements: {
            create: [
              {
                type: 'OTHER',
                name: 'Опыт работы от 3 лет',
                required: true,
                sortOrder: 0,
              },
            ],
          },
          certifications: {
            create: [{ type: 'NAKS', name: 'НАКС', required: true }],
          },
        }),
      }),
    );
  });

  it('rejects invalid salary range before database writes', async () => {
    const prisma = {
      employerMember: employerMemberMock(),
      $transaction: vi.fn(),
    };
    const service = new VacancyService(prisma as never, notificationsMock());
    await expect(
      service.create('user-id', UserRole.EMPLOYER, 'employer-id', {
        ...baseDto,
        salaryMin: 200000,
        salaryMax: 100000,
      }),
    ).rejects.toMatchObject({
      response: { message: 'salaryMin must not exceed salaryMax' },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('requires employer membership for vacancy management', async () => {
    const prisma = {
      employerMember: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const service = new VacancyService(prisma as never, notificationsMock());
    await expect(
      service.submit(
        'user-id',
        UserRole.EMPLOYER,
        'other-employer',
        'vacancy-id',
      ),
    ).rejects.toMatchObject({ response: { code: 'EMPLOYER_ACCESS_DENIED' } });
  });

  it.each([
    [VacancyStatus.PUBLISHED, VacancyStatus.PAUSED],
    [VacancyStatus.PAUSED, VacancyStatus.PUBLISHED],
    [VacancyStatus.PAUSED, VacancyStatus.CLOSED],
    [VacancyStatus.CLOSED, VacancyStatus.ARCHIVED],
  ])('supports lifecycle transition %s -> %s', async (current, next) => {
    const prisma = {
      employerMember: employerMemberMock(),
      vacancy: {
        findFirst: vi
          .fn()
          .mockResolvedValue({ id: 'vacancy-id', status: current }),
        update: vi.fn().mockResolvedValue({ id: 'vacancy-id', status: next }),
      },
    };
    const service = new VacancyService(prisma as never, notificationsMock());
    const method =
      next === VacancyStatus.PAUSED
        ? 'pause'
        : next === VacancyStatus.PUBLISHED
          ? 'resume'
          : next === VacancyStatus.CLOSED
            ? 'close'
            : 'archive';
    const result = await service[method](
      'user-id',
      UserRole.EMPLOYER,
      'employer-id',
      'vacancy-id',
    );
    expect(result).toEqual({ id: 'vacancy-id', status: next });
  });

  it('rejects an invalid lifecycle transition', async () => {
    const prisma = {
      employerMember: employerMemberMock(),
      vacancy: {
        findFirst: vi
          .fn()
          .mockResolvedValue({ id: 'vacancy-id', status: VacancyStatus.DRAFT }),
      },
    };
    const service = new VacancyService(prisma as never, notificationsMock());
    await expect(
      service.pause('user-id', UserRole.EMPLOYER, 'employer-id', 'vacancy-id'),
    ).rejects.toMatchObject({
      response: { code: 'VACANCY_INVALID_STATUS_TRANSITION' },
    });
  });

  it.each([
    [VacancyStatus.DRAFT, VacancyStatus.PENDING_MODERATION],
    [VacancyStatus.PENDING_MODERATION, VacancyStatus.MODERATION],
    [VacancyStatus.MODERATION, VacancyStatus.PUBLISHED],
    [VacancyStatus.MODERATION, VacancyStatus.REJECTED],
    [VacancyStatus.REJECTED, VacancyStatus.PENDING_MODERATION],
  ])('supports moderation transition %s -> %s', async (current, next) => {
    const prisma = moderationTransactionMock(current, next);
    const service = new VacancyService(prisma as never, notificationsMock());
    const result =
      next === VacancyStatus.MODERATION
        ? await service.startModeration(
            'moderator-id',
            UserRole.MODERATOR,
            'vacancy-id',
            stamp,
          )
        : next === VacancyStatus.PUBLISHED
          ? await service.approve(
              'moderator-id',
              UserRole.MODERATOR,
              'vacancy-id',
              stamp,
            )
          : next === VacancyStatus.REJECTED
            ? await service.reject(
                'moderator-id',
                UserRole.MODERATOR,
                'vacancy-id',
                {
                  ...stamp,
                  reasons: ['OTHER'],
                  comment: 'Не хватает документов',
                },
              )
            : await service.submit(
                'user-id',
                UserRole.EMPLOYER,
                'employer-id',
                'vacancy-id',
              );
    expect(result).toMatchObject({ id: 'vacancy-id', status: next });
    const expectedAction =
      next === VacancyStatus.MODERATION
        ? VacancyModerationAction.START_MODERATION
        : next === VacancyStatus.PUBLISHED
          ? VacancyModerationAction.APPROVE
          : next === VacancyStatus.REJECTED
            ? VacancyModerationAction.REJECT
            : current === VacancyStatus.DRAFT
              ? VacancyModerationAction.SUBMIT
              : VacancyModerationAction.RESUBMIT;
    expect(prisma.tx.vacancyModerationAudit.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId:
          next === VacancyStatus.PENDING_MODERATION
            ? 'user-id'
            : 'moderator-id',
        action: expectedAction,
        roundId: 'round-id',
        fromStatus: current,
        toStatus: next,
      }),
    });
  });

  it.each([
    VacancyStatus.PENDING_MODERATION,
    VacancyStatus.MODERATION,
    VacancyStatus.UNPUBLISHED,
  ])('cannot archive %s through DELETE', async (status) => {
    const prisma = moderationTransactionMock(status, VacancyStatus.ARCHIVED);
    const service = new VacancyService(prisma as never, notificationsMock());
    await expect(
      service.remove('user', UserRole.EMPLOYER, 'company', 'vacancy-id'),
    ).rejects.toMatchObject({
      response: { code: 'VACANCY_INVALID_STATUS_TRANSITION' },
    });
  });

  it('queues an in-app notification for employer members when a vacancy is approved', async () => {
    const prisma = moderationTransactionMock(
      VacancyStatus.MODERATION,
      VacancyStatus.PUBLISHED,
    );
    prisma.tx.vacancy.findUnique.mockResolvedValue({
      id: 'vacancy-id',
      title: 'Оператор',
      status: VacancyStatus.MODERATION,
      employer: { members: [{ userId: 'employer-user-1' }] },
    });
    const notifications = notificationsMock();
    const service = new VacancyService(prisma as never, notifications);

    await service.approve(
      'moderator-id',
      UserRole.MODERATOR,
      'vacancy-id',
      stamp,
    );

    expect(notifications.enqueue).toHaveBeenCalledWith(
      prisma.tx,
      expect.objectContaining({
        eventKey: 'vacancy-moderation:audit-id',
        userIds: ['employer-user-1'],
        type: NotificationType.VACANCY_PUBLISHED,
      }),
    );
  });

  it('queues an in-app notification with the rejection reason for employer members', async () => {
    const prisma = moderationTransactionMock(
      VacancyStatus.MODERATION,
      VacancyStatus.REJECTED,
    );
    prisma.tx.vacancy.findUnique.mockResolvedValue({
      id: 'vacancy-id',
      title: 'Оператор',
      status: VacancyStatus.MODERATION,
      employer: { members: [{ userId: 'employer-user-1' }] },
    });
    const notifications = notificationsMock();
    const service = new VacancyService(prisma as never, notifications);

    await service.reject('moderator-id', UserRole.MODERATOR, 'vacancy-id', {
      ...stamp,
      reasons: ['OTHER'],
      comment: 'Добавьте документы',
    });

    expect(notifications.enqueue).toHaveBeenCalledWith(
      prisma.tx,
      expect.objectContaining({
        eventKey: 'vacancy-moderation:audit-id',
        userIds: ['employer-user-1'],
        type: NotificationType.VACANCY_REJECTED,
        data: expect.objectContaining({
          href: '/employer/vacancies/vacancy-id/edit',
        }),
        message: expect.stringContaining('Добавьте документы'),
      }),
    );
  });

  it('keeps status and audit in one transaction when audit creation fails', async () => {
    const prisma = moderationTransactionMock(
      VacancyStatus.MODERATION,
      VacancyStatus.PUBLISHED,
    );
    prisma.tx.vacancyModerationAudit.create.mockRejectedValue(
      new Error('audit unavailable'),
    );
    const service = new VacancyService(prisma as never, notificationsMock());

    await expect(
      service.approve('moderator-id', UserRole.MODERATOR, 'vacancy-id', stamp),
    ).rejects.toThrow('audit unavailable');
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('returns a paginated safe audit response', async () => {
    const prisma = {
      vacancyModerationAudit: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'audit-id',
            action: 'REJECT',
            fromStatus: 'MODERATION',
            toStatus: 'REJECTED',
            comment: 'Причина',
            actor: { id: 'moderator-id', role: 'MODERATOR' },
            createdAt: new Date(),
          },
        ]),
        count: vi.fn().mockResolvedValue(1),
      },
      $transaction: vi.fn().mockResolvedValue([
        [
          {
            id: 'audit-id',
            action: 'REJECT',
            fromStatus: 'MODERATION',
            toStatus: 'REJECTED',
            comment: 'Причина',
            actor: { id: 'moderator-id', role: 'MODERATOR' },
            createdAt: new Date(),
          },
        ],
        1,
      ]),
    };
    const service = new VacancyService(prisma as never, notificationsMock());
    const result = await service.listModerationAudit('vacancy-id', 1, 20);

    expect(result.items[0]).toEqual(
      expect.objectContaining({
        action: 'REJECT',
        actor: { id: 'moderator-id', role: 'MODERATOR' },
      }),
    );
    expect(result.items[0]).not.toHaveProperty('passwordHash');
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
  });

  it('lists only pending and in-review vacancies with server pagination', async () => {
    const items = [
      { id: 'queued-id', status: VacancyStatus.PENDING_MODERATION },
    ];
    const findMany = vi.fn().mockResolvedValue(items);
    const count = vi.fn().mockResolvedValue(21);
    const prisma = {
      vacancy: { findMany, count },
      $transaction: vi.fn(async (operations: readonly Promise<unknown>[]) =>
        Promise.all(operations),
      ),
    };
    const service = new VacancyService(prisma as never, notificationsMock());

    const result = await service.listModerationQueue({
      page: 2,
      limit: 20,
      search: '  оператор  ',
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: {
            in: [VacancyStatus.PENDING_MODERATION, VacancyStatus.MODERATION],
          },
          OR: [
            { id: { contains: 'оператор', mode: 'insensitive' } },
            { title: { contains: 'оператор', mode: 'insensitive' } },
            {
              employer: {
                is: {
                  OR: [
                    {
                      legalName: { contains: 'оператор', mode: 'insensitive' },
                    },
                    {
                      shortName: { contains: 'оператор', mode: 'insensitive' },
                    },
                  ],
                },
              },
            },
          ],
        },
        orderBy: { createdAt: 'asc' },
        skip: 20,
        take: 20,
      }),
    );
    expect(result).toEqual({
      items,
      meta: { page: 2, limit: 20, total: 21, totalPages: 2 },
    });
  });

  it('can filter the moderation queue to a single active status', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    const prisma = {
      vacancy: { findMany, count },
      $transaction: vi.fn(async (operations: readonly Promise<unknown>[]) =>
        Promise.all(operations),
      ),
    };
    const service = new VacancyService(prisma as never, notificationsMock());

    await service.listModerationQueue({
      page: 1,
      limit: 20,
      status: VacancyStatus.MODERATION,
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: VacancyStatus.MODERATION },
      }),
    );
  });
});

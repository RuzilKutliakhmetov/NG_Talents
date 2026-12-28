import type { NotificationsService } from '../notifications/notifications.service.js';
import {
  canWithdraw,
  canEmployerTransition,
} from './application-status.policy.js';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  ApplicationStatus,
  NotificationType,
  UserRole,
  VacancyStatus,
} from '../generated/prisma/client.js';
import { ApplicationService } from './application.service.js';

function notificationsMock() {
  return {
    enqueue: vi
      .fn<NotificationsService['enqueue']>()
      .mockResolvedValue(undefined),
  };
}

describe('ApplicationService', () => {
  it.each([
    ['review', ['VIEWED', 'IN_REVIEW']],
    ['completed', ['REJECTED', 'WITHDRAWN', 'HIRED']],
  ] as const)('filters and counts the same %s lane', async (stage, statuses) => {
    const findMany = vi.fn(async (_query: { where: unknown }) => []);
    const count = vi.fn(async () => 17);
    const db = {
      employerMember: { findUnique: async () => ({ memberRole: 'HR' }) },
      application: { findMany, count },
      $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
    };
    const service = new ApplicationService(db as never, notificationsMock());
    const result = await service.listEmployerApplications('u', UserRole.EMPLOYER, 'e', {
      stage, vacancyId: 'v', search: 'Иван React', page: 2, limit: 8,
      sort: 'appliedAt', direction: 'desc',
    });
    const query = findMany.mock.calls[0][0];
    expect(query).toMatchObject({
      skip: 8, take: 8,
      where: {
        vacancy: { employerId: 'e' }, vacancyId: 'v',
        status: { in: statuses },
        candidate: { candidateProfile: { isPublic: true, hideFromEmployers: false } },
        AND: [expect.anything(), expect.anything()],
      },
    });
    expect(count).toHaveBeenCalledWith({ where: query.where });
    expect(result.pagination.totalPages).toBe(3);
  });
  it.each([
    [false, false],
    [true, true],
    [false, true],
    [true, false],
  ])(
    'applies profile visibility public=%s hidden=%s',
    async (isPublic, hideFromEmployers) => {
      const profile = { isPublic, hideFromEmployers, showContacts: false };
      const row = {
        id: 'a',
        status: 'NEW',
        employerComment: 'internal',
        conversation: { id: 'private-chat' },
        coverLetter: 'secret',
        resumeSnapshot: { summary: 'secret' },
        vacancy: { employerId: 'e' },
        candidate: {
          firstName: 'Alice',
          lastName: 'Last',
          email: 'private',
          candidateProfile: profile,
        },
      };
      const db = {
        employerMember: { findUnique: async () => ({ memberRole: 'HR' }) },
        application: {
          findMany: async () => [row],
          count: async () => 1,
          findUnique: async () => row,
        },
        $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
      };
      const service = new ApplicationService(db as never, notificationsMock());
      const args = ['u', UserRole.EMPLOYER, 'e'] as const;
      const list = await service.listEmployerApplications(...args, {
        page: 1,
        limit: 10,
        sort: 'createdAt',
        direction: 'desc',
      });
      const item = list.items[0];
      expect(item.candidate.email).toBeNull();
      expect(item).not.toHaveProperty('resumeSnapshot');
      expect(item).not.toHaveProperty('coverLetter');
      if (!isPublic || hideFromEmployers) {
        expect(item.hidden).toBe(true);
        expect(item.allowedStatuses).toEqual([]);
        expect(item.conversationId).toBeNull();
        expect(JSON.stringify(item)).not.toContain('Alice');
        await expect(
          service.getEmployerApplication(...args, 'a'),
        ).rejects.toMatchObject({ status: 404 });
        await expect(
          service.getEmployerApplicationResume(...args, 'a'),
        ).rejects.toMatchObject({ status: 404 });
        await expect(
          service.getEmployerHistory(...args, 'a'),
        ).rejects.toMatchObject({ status: 404 });
        await expect(service.markViewed(...args, 'a')).rejects.toMatchObject({
          status: 404,
        });
        await expect(
          service.updateEmployerComment(...args, 'a', { comment: 'x' }),
        ).rejects.toMatchObject({ status: 404 });
        await expect(
          service.changeApplicationStatus(...args, 'a', {
            status: ApplicationStatus.VIEWED,
          }),
        ).rejects.toMatchObject({ status: 404 });
        profile.isPublic = true;
        profile.hideFromEmployers = false;
      }
      await expect(
        service.getEmployerApplication(...args, 'a'),
      ).resolves.toMatchObject({
        employerComment: 'internal',
        candidate: { email: null },
        resumeSnapshot: { summary: 'secret' },
      });
    },
  );
  it('keeps internal notes out of list, detail and withdrawal', async () => {
    const row = {
      id: 'a',
      candidateId: 'c',
      employerComment: 'private',
      status: ApplicationStatus.NEW,
    };
    const db = {
      application: {
        findMany: async () => [row],
        count: async () => 1,
        findUnique: async () => row,
        update: async () => row,
      },
      applicationStatusHistory: { create: vi.fn() },
      $transaction: vi.fn(),
    };
    db.$transaction.mockImplementation((arg) =>
      Array.isArray(arg) ? Promise.all(arg) : arg(db),
    );
    const service = new ApplicationService(db as never, notificationsMock());
    const list = await service.listCandidateApplications('c', {
      page: 1,
      limit: 10,
      sort: 'createdAt',
      direction: 'desc',
    });
    for (const result of [
      list.items[0],
      await service.getCandidateApplication('c', 'a'),
      await service.withdrawApplication('c', UserRole.CANDIDATE, 'a'),
    ]) {
      expect(result).not.toHaveProperty('employerComment');
      expect(result.id).toBe('a');
    }
    expect(row.employerComment).toBe('private');
  });

  it('creates a candidate application and records initial history', async () => {
    const tx = {
      $queryRaw:vi.fn().mockResolvedValue([{id:'vacancy'}]),
      application: {
        createManyAndReturn: vi.fn().mockResolvedValue([
          {
            id: 'app-1',
            employerComment: 'private',
            vacancyId: 'vacancy-1',
            candidateId: 'user-1',
            status: ApplicationStatus.NEW,
            coverLetter: 'hello',
            candidateComment: 'comment',
          },
        ]),
      },
      conversation: {
        create: vi.fn().mockResolvedValue({ id: 'conversation-1' }),
      },
      applicationStatusHistory: {
        create: vi.fn().mockResolvedValue({ id: 'history-1' }),
      },
    };

    const prisma = {
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'user-1', role: UserRole.CANDIDATE }),
      },
      vacancy: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'vacancy-1',
          status: VacancyStatus.PUBLISHED,
          title: 'Оператор',
          employer: { members: [{ userId: 'employer-user-1' }] },
        }),
      },
      $transaction: vi.fn(async (cb: (client: typeof tx) => unknown) => cb(tx)),
    };

    const notifications = notificationsMock();
    const service = new ApplicationService(prisma as never, notifications);
    const result = await service.createApplication(
      'user-1',
      UserRole.CANDIDATE,
      {
        vacancyId: 'vacancy-1',
        coverLetter: 'hello',
        candidateComment: 'comment',
      },
    );

    expect(result).not.toHaveProperty('employerComment');
    expect(result).toMatchObject({
      id: 'app-1',
      status: ApplicationStatus.NEW,
    });
    expect(tx.applicationStatusHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: 'user-1',
        actorRole: UserRole.CANDIDATE,
        fromStatus: null,
        toStatus: ApplicationStatus.NEW,
      }),
    });
    expect(tx.conversation.create).toHaveBeenCalledWith({
      data: { applicationId: 'app-1' },
    });
    expect(notifications.enqueue).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        eventKey: 'application-created:app-1',
        userIds: ['employer-user-1'],
        type: NotificationType.NEW_APPLICATION,
      }),
    );
  });

  it('stops before creating related records when the application insert is skipped', async () => {
    const tx = {
      $queryRaw:vi.fn().mockResolvedValue([{id:'vacancy'}]),
      application: { createManyAndReturn: vi.fn().mockResolvedValue([]) },
      conversation: { create: vi.fn() },
      applicationStatusHistory: { create: vi.fn() },
    };
    const db = {
      vacancy: {
        findUnique: async () => ({ status: VacancyStatus.PUBLISHED }),
      },
      user: { findUnique: async () => ({ role: UserRole.CANDIDATE }) },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const notifications = notificationsMock();
    const service = new ApplicationService(db as never, notifications);
    await expect(
      service.createApplication('c', UserRole.CANDIDATE, { vacancyId: 'v' }),
    ).rejects.toMatchObject({
      status: 409,
      response: { code: 'APPLICATION_ALREADY_EXISTS' },
    });
    expect(tx.conversation.create).not.toHaveBeenCalled();
    expect(tx.applicationStatusHistory.create).not.toHaveBeenCalled();
    expect(notifications.enqueue).not.toHaveBeenCalled();
  });

  it('creates an application with an owned resume', async () => {
    const tx = {
      $queryRaw:vi.fn().mockResolvedValue([{id:'vacancy'}]),
      application: {
        createManyAndReturn: vi
          .fn()
          .mockResolvedValue([{ id: 'app-1', resumeId: 'resume-1' }]),
      },
      conversation: {
        create: vi.fn().mockResolvedValue({ id: 'conversation-1' }),
      },
      applicationStatusHistory: { create: vi.fn() },
    };
    const prisma = {
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'user-1', role: UserRole.CANDIDATE }),
      },
      vacancy: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'vacancy-1',
          status: VacancyStatus.PUBLISHED,
        }),
      },
      resume: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'resume-1',
          title: 'Backend resume',
          candidateProfile: {
            experiences: [],
            educations: [],
            certifications: [],
            portfolioLinks: [],
            languages: [
              {
                candidateProfileId: 'private',
                name: 'French',
                level: 'C1',
                sortOrder: 0,
              },
            ],
          },
          status: 'PUBLISHED',
          desiredPosition: 'Backend',
          specialization: null,
          summary: null,
          experienceYears: null,
          desiredSalaryMin: null,
          desiredSalaryMax: null,
          salaryCurrency: 'RUB',
          employmentType: null,
          workSchedule: null,
          workFormat: null,
          city: null,
          geoPreferences: null,
          isPublic: true,
          experiences: [],
          educations: [],
          skills: [],
          languages: [],
          certifications: [],
          portfolioLinks: [],
        }),
      },
      $transaction: vi.fn(async (cb: (client: typeof tx) => unknown) => cb(tx)),
    };
    const service = new ApplicationService(
      prisma as never,
      notificationsMock(),
    );

    await service.createApplication('user-1', UserRole.CANDIDATE, {
      vacancyId: 'vacancy-1',
      resumeId: 'resume-1',
    });

    expect(prisma.resume.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'resume-1',
          userId: 'user-1',
          candidateProfile: { userId: 'user-1' },
        },
      }),
    );
    expect(tx.application.createManyAndReturn).toHaveBeenCalledWith({
      skipDuplicates: true,
      data: expect.objectContaining({
        resumeId: 'resume-1',
        resumeSnapshot: expect.objectContaining({
          resumeId: 'resume-1',
          desiredSalary: null,
          languages: [{ name: 'French', level: 'C1', sortOrder: 0 }],
        }),
      }),
    });
  });

  it.each(['DRAFT', 'ARCHIVED'])(
    'rejects a %s resume at application time',
    async (status) => {
      const prisma = {
        user: {
          findUnique: vi
            .fn()
            .mockResolvedValue({ id: 'user-1', role: UserRole.CANDIDATE }),
        },
        vacancy: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'vacancy-1',
            status: VacancyStatus.PUBLISHED,
          }),
        },
        resume: {
          findFirst: vi.fn().mockResolvedValue({
            id: 'resume-1',
            title: 'Resume',
            status,
            experiences: [],
            educations: [],
            skills: [],
            languages: [],
            certifications: [],
            portfolioLinks: [],
          }),
        },
      };
      const service = new ApplicationService(
        prisma as never,
        notificationsMock(),
      );

      await expect(
        service.createApplication('user-1', UserRole.CANDIDATE, {
          vacancyId: 'vacancy-1',
          resumeId: 'resume-1',
        }),
      ).rejects.toMatchObject({
        response: { code: 'RESUME_NOT_PUBLISHED' },
      });
    },
  );

  it('rejects an application with another candidate resume', async () => {
    const prisma = {
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'user-1', role: UserRole.CANDIDATE }),
      },
      vacancy: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'vacancy-1',
          status: VacancyStatus.PUBLISHED,
        }),
      },
      resume: { findFirst: vi.fn().mockResolvedValue(null) },
      $transaction: vi.fn(),
    };
    const service = new ApplicationService(
      prisma as never,
      notificationsMock(),
    );

    await expect(
      service.createApplication('user-1', UserRole.CANDIDATE, {
        vacancyId: 'vacancy-1',
        resumeId: 'resume-2',
      }),
    ).rejects.toMatchObject({ response: { code: 'RESUME_NOT_FOUND' } });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects non-candidates from creating applications', async () => {
    const prisma = {
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'user-1', role: UserRole.EMPLOYER }),
      },
    };
    const service = new ApplicationService(
      prisma as never,
      notificationsMock(),
    );

    await expect(
      service.createApplication('user-1', UserRole.EMPLOYER, {
        vacancyId: 'vacancy-1',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('checks every employer transition and allows withdrawal only from active states', () => {
    const expected: Record<ApplicationStatus, string[]> = {
      NEW: ['VIEWED', 'IN_REVIEW'],
      VIEWED: ['NEW', 'IN_REVIEW'],
      IN_REVIEW: ['VIEWED', 'INTERVIEW', 'REJECTED'],
      INTERVIEW: ['OFFER', 'REJECTED'],
      OFFER: ['HIRED', 'REJECTED'],
      HIRED: [],
      REJECTED: [],
      WITHDRAWN: [],
    };
    for (const from of Object.values(ApplicationStatus)) {
      expect(canWithdraw(from)).toBe(expected[from].length > 0);
      for (const to of Object.values(ApplicationStatus)) {
        expect(canEmployerTransition(from, to), from + ' -> ' + to).toBe(
          expected[from].includes(to),
        );
      }
    }
  });

  it.each([UserRole.ADMIN, UserRole.MODERATOR, UserRole.CANDIDATE])(
    'does not grant employer rights to %s',
    async (role) => {
      const service = new ApplicationService({} as never, notificationsMock());
      await expect(
        service.changeApplicationStatus('u', role, 'e', 'a', {
          status: ApplicationStatus.VIEWED,
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.markViewed('u', role, 'e', 'a'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    },
  );

  it('requires candidate role for withdrawal even with a matching user id', async () => {
    const service = new ApplicationService({} as never, notificationsMock());
    await expect(
      service.withdrawApplication('c', UserRole.EMPLOYER, 'a'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('queues an in-app notification for the candidate after a status change', async () => {
    const tx = {
      application: {
        update: vi.fn().mockResolvedValue({
          id: 'app-1',
          status: ApplicationStatus.IN_REVIEW,
        }),
      },
      applicationStatusHistory: {
        create: vi.fn().mockResolvedValue({ id: 'history-1' }),
      },
    };
    const prisma = {
      employerMember: {
        findUnique: vi.fn().mockResolvedValue({ memberRole: 'OWNER' }),
      },
      application: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'app-1',
          candidateId: 'candidate-1',
          candidate: {
            candidateProfile: { isPublic: true, hideFromEmployers: false },
          },
          status: ApplicationStatus.NEW,
          vacancy: {
            employerId: 'employer-1',
            title: 'Оператор',
          },
        }),
      },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const notifications = notificationsMock();
    const service = new ApplicationService(prisma as never, notifications);

    await service.changeApplicationStatus(
      'employer-user-1',
      UserRole.EMPLOYER,
      'employer-1',
      'app-1',
      { status: ApplicationStatus.IN_REVIEW },
    );

    expect(notifications.enqueue).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        eventKey: 'application-status:history-1',
        userIds: ['candidate-1'],
        type: NotificationType.APPLICATION_STATUS_CHANGED,
      }),
    );
  });

  it('prevents employer access to another employer application', async () => {
    const prisma = {
      application: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'app-1',
          vacancyId: 'vacancy-1',
          vacancy: { employerId: 'employer-2' },
        }),
      },
      employerMember: {
        findUnique: vi.fn().mockResolvedValue({
          employerId: 'employer-1',
          userId: 'user-1',
          memberRole: 'OWNER',
        }),
      },
    };

    const service = new ApplicationService(
      prisma as never,
      notificationsMock(),
    );
    await expect(
      service.getEmployerApplication(
        'user-1',
        UserRole.EMPLOYER,
        'employer-1',
        'app-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('loads employer application details without including the scalar resume snapshot', async () => {
    const application = {
      id: 'app-1',
      vacancy: { employerId: 'employer-1' },
      candidate: {
        id: 'candidate-1',
        firstName: 'Candidate',
        lastName: 'One',
        email: 'candidate@example.test',
        candidateProfile: {
          isPublic: true,
          hideFromEmployers: false,
          showContacts: true,
        },
      },
      resumeSnapshot: { desiredPosition: 'Engineer' },
    };
    const prisma = {
      employerMember: {
        findUnique: vi.fn().mockResolvedValue({
          employerId: 'employer-1',
          userId: 'user-1',
          memberRole: 'OWNER',
        }),
      },
      application: {
        findUnique: vi.fn().mockResolvedValue(application),
      },
    };
    const service = new ApplicationService(
      prisma as never,
      notificationsMock(),
    );

    await expect(
      service.getEmployerApplication(
        'user-1',
        UserRole.EMPLOYER,
        'employer-1',
        'app-1',
      ),
    ).resolves.toMatchObject({
      resumeSnapshot: { desiredPosition: 'Engineer' },
    });

    const query = prisma.application.findUnique.mock.calls[0][0];
    expect(query.include).not.toHaveProperty('resumeSnapshot');
  });
});

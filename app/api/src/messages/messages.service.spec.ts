import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { INTERCEPTORS_METADATA } from '@nestjs/common/constants';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import express from 'express';
import { of } from 'rxjs';
import request from 'supertest';
import { MessagesController } from './messages.controller.js';
import {
  ApplicationStatus,
  NotificationType,
  UserRole,
  UserStatus,
  VacancyStatus,
} from '../generated/prisma/client.js';
import { ConversationListQueryDto } from './dto/conversation-list-query.dto.js';
import { MessagesService } from './messages.service.js';

function applicationConversation(candidateId = 'candidate-1') {
  return {
    id: 'conversation-1',
    applicationId: 'application-1',
    updatedAt: new Date(),
    application: {
      id: 'application-1',
      status: ApplicationStatus.NEW,
      candidateId,
      candidate: {
        id: candidateId,
        firstName: 'Алексей',
        lastName: 'Кандидатов',
      },
      vacancy: {
        id: 'vacancy-1',
        title: 'Оператор',
        status: VacancyStatus.PUBLISHED,
        employerId: 'employer-1',
        employer: {
          id: 'employer-1',
          legalName: 'Работодатель',
          shortName: 'Компания',
          logoStorageKey: 'employers/employer-1/logo.png',
        },
      },
    },
  };
}

function notificationsMock() {
  return { enqueue: vi.fn().mockResolvedValue(undefined) };
}

function realtimeMock() {
  return {
    emitToUser: vi.fn(),
    getPresence: vi.fn().mockResolvedValue({
      isOnline: false,
      lastActiveAt: null as string | null,
    }),
  };
}

function storageMock() {
  return {
    putObject: vi.fn(),
    createDownloadUrl: vi.fn().mockResolvedValue('https://files.example/logo'),
  };
}

describe('MessagesService', () => {
  it('returns vacancy details and employer logo and online state to candidates', async () => {
    const realtime = realtimeMock();
    realtime.getPresence.mockResolvedValue({
      isOnline: true,
      lastActiveAt: null,
    });
    const storage = storageMock();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'candidate-1',
          role: UserRole.CANDIDATE,
          status: UserStatus.ACTIVE,
        }),
      },
      conversation: {
        findUnique: vi.fn().mockResolvedValue(applicationConversation()),
      },
      employerMember: {
        findMany: vi.fn().mockResolvedValue([{ userId: 'hr-1' }]),
      },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtime as never,
      storage as never,
    );

    const detail = await service.getConversation(
      'candidate-1',
      UserRole.CANDIDATE,
      'conversation-1',
    );

    expect(detail).toMatchObject({
      vacancyTitle: 'Оператор',
      vacancyStatus: VacancyStatus.PUBLISHED,
      otherParticipant: {
        displayName: 'Компания',
        logoUrl: 'https://files.example/logo',
        isOnline: true,
      },
    });
    expect(storage.createDownloadUrl).toHaveBeenCalledWith(
      'employers/employer-1/logo.png',
    );
    expect(realtime.getPresence).toHaveBeenCalledWith(['hr-1']);
  });

  it('falls back to the latest employer login when no presence time is stored', async () => {
    const realtime = realtimeMock();
    realtime.getPresence.mockResolvedValue({
      isOnline: false,
      lastActiveAt: null,
    });
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'candidate-1',
          role: UserRole.CANDIDATE,
          status: UserStatus.ACTIVE,
        }),
      },
      conversation: {
        findUnique: vi.fn().mockResolvedValue(applicationConversation()),
      },
      employerMember: {
        findMany: vi.fn().mockResolvedValue([
          {
            userId: 'hr-1',
            user: {
              lastLoginAt: new Date('2026-12-17T08:00:00.000Z'),
              status: UserStatus.ACTIVE,
            },
          },
        ]),
      },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtime as never,
      storageMock() as never,
    );

    const detail = await service.getConversation(
      'candidate-1',
      UserRole.CANDIDATE,
      'conversation-1',
    );

    expect(detail.otherParticipant).toMatchObject({
      isOnline: false,
      lastActiveAt: '2026-12-17T08:00:00.000Z',
    });
  });

  it('masks hidden candidate names in conversation and message history', async () => {
    const conversation = applicationConversation();
    Object.assign(conversation.application.candidate, {
      candidateProfile: { isPublic: true, hideFromEmployers: true },
    });
    const db = {
      user: {
        findUnique: async () => ({
          role: UserRole.EMPLOYER,
          status: UserStatus.ACTIVE,
        }),
      },
      employerMember: {
        findMany: async () => [{ employerId: 'employer-1', userId: 'hr' }],
      },
      conversation: { findUnique: async () => conversation },
      message: {
        findMany: async () => [
          {
            sender: {
              firstName: 'Alice',
              lastName: 'Last',
              role: UserRole.CANDIDATE,
            },
          },
        ],
        count: async () => 1,
      },
      $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
    };
    const service = new MessagesService(
      db as never,
      notificationsMock() as never,
      realtimeMock() as never,
      storageMock() as never,
    );
    const args = ['hr', UserRole.EMPLOYER, conversation.id] as const;
    expect(
      (await service.getConversation(...args)).otherParticipant.displayName,
    ).toBe('Кандидат');
    expect(
      (await service.getMessages(...args, { page: 1, limit: 10 })).items[0]
        .sender,
    ).toMatchObject({ firstName: 'Кандидат', lastName: '' });
  });
  it('does not disclose a conversation to a different candidate', async () => {
    const conversation = vi.fn().mockResolvedValue(applicationConversation());
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'candidate-2',
          role: UserRole.CANDIDATE,
          status: UserStatus.ACTIVE,
        }),
      },
      conversation: { findUnique: conversation },
      employerMember: { findMany: vi.fn().mockResolvedValue([]) },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtimeMock() as never,
      storageMock() as never,
    );

    await expect(
      service.getConversation(
        'candidate-2',
        UserRole.CANDIDATE,
        'conversation-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not disclose a conversation to a member of another employer', async () => {
    const membershipFindMany = vi.fn(
      ({ where }: { where: Record<string, unknown> }) => {
        if (where.userId === 'employer-user-1') {
          return Promise.resolve([{ employerId: 'other-employer' }]);
        }
        return Promise.resolve([{ userId: 'employer-user-2' }]);
      },
    );
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'employer-user-1',
          role: UserRole.EMPLOYER,
          status: UserStatus.ACTIVE,
        }),
      },
      employerMember: { findMany: membershipFindMany },
      conversation: {
        findUnique: vi.fn().mockResolvedValue(applicationConversation()),
      },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtimeMock() as never,
      storageMock() as never,
    );

    await expect(
      service.getConversation(
        'employer-user-1',
        UserRole.EMPLOYER,
        'conversation-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('denies moderator access even when the role has other privileged permissions', async () => {
    const userFindUnique = vi.fn();
    const conversationFindUnique = vi.fn();
    const prisma = {
      user: { findUnique: userFindUnique },
      conversation: { findUnique: conversationFindUnique },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtimeMock() as never,
      storageMock() as never,
    );

    await expect(
      service.listConversations(
        'moderator-1',
        UserRole.MODERATOR,
        new ConversationListQueryDto(),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(userFindUnique).toHaveBeenCalledWith({
      where: { id: 'moderator-1' },
      select: { id: true, role: true, status: true },
    });
    expect(conversationFindUnique).not.toHaveBeenCalled();
  });

  it('returns a previously accepted message when the same idempotency key is retried', async () => {
    const existing = {
      id: 'message-1',
      body: 'Здравствуйте',
      sender: { id: 'candidate-1' },
    };
    const messageFindUnique = vi.fn().mockResolvedValue(existing);
    const transaction = vi.fn();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'candidate-1',
          role: UserRole.CANDIDATE,
          status: UserStatus.ACTIVE,
        }),
      },
      conversation: {
        findUnique: vi.fn().mockResolvedValue(applicationConversation()),
      },
      employerMember: {
        findMany: vi.fn().mockResolvedValue([{ userId: 'employer-1' }]),
      },
      message: { findUnique: messageFindUnique },
      $transaction: transaction,
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtimeMock() as never,
      storageMock() as never,
    );

    const result = await service.sendMessage(
      'candidate-1',
      UserRole.CANDIDATE,
      'conversation-1',
      {
        body: 'Здравствуйте',
        clientMessageId: 'f53d9dad-0ee1-4fa2-9004-08e152aad14e',
      },
    );

    expect(result).toBe(existing);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('rejects reuse of an idempotency key with different content', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'candidate-1',
          role: UserRole.CANDIDATE,
          status: UserStatus.ACTIVE,
        }),
      },
      conversation: {
        findUnique: vi.fn().mockResolvedValue(applicationConversation()),
      },
      employerMember: {
        findMany: vi.fn().mockResolvedValue([{ userId: 'employer-1' }]),
      },
      message: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'message-1',
          body: 'Original',
          sender: { id: 'candidate-1' },
        }),
      },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtimeMock() as never,
      storageMock() as never,
    );

    await expect(
      service.sendMessage('candidate-1', UserRole.CANDIDATE, 'conversation-1', {
        body: 'Different content',
        clientMessageId: 'f53d9dad-0ee1-4fa2-9004-08e152aad14e',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects whitespace-only message bodies', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'candidate-1',
          role: UserRole.CANDIDATE,
          status: UserStatus.ACTIVE,
        }),
      },
      conversation: {
        findUnique: vi.fn().mockResolvedValue(applicationConversation()),
      },
      employerMember: {
        findMany: vi.fn().mockResolvedValue([{ userId: 'employer-1' }]),
      },
      message: { findUnique },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtimeMock() as never,
      storageMock() as never,
    );

    await expect(
      service.sendMessage('candidate-1', UserRole.CANDIDATE, 'conversation-1', {
        body: '   ',
        clientMessageId: 'f53d9dad-0ee1-4fa2-9004-08e152aad14e',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    'persists a message and queues notifications (multipart: %s)',
    async (multipart) => {
      const created = {
        id: 'message-1',
        conversationId: 'conversation-1',
        senderId: 'candidate-1',
        body: 'Здравствуйте',
        sender: { id: 'candidate-1', role: UserRole.CANDIDATE },
        readAt: null,
        createdAt: new Date(),
      };
      const tx = {
        message: { create: vi.fn().mockResolvedValue(created) },
        conversation: { update: vi.fn().mockResolvedValue({}) },
      };
      const notifications = notificationsMock();
      const prisma = {
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'candidate-1',
            role: UserRole.CANDIDATE,
            status: UserStatus.ACTIVE,
          }),
        },
        conversation: {
          findUnique: vi.fn().mockResolvedValue(applicationConversation()),
        },
        employerMember: {
          findMany: vi.fn().mockResolvedValue([{ userId: 'employer-1' }]),
        },
        message: {
          findUnique: vi.fn().mockResolvedValue(null),
          count: vi.fn().mockResolvedValue(0),
        },
        $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) =>
          callback(tx),
        ),
      };
      const service = new MessagesService(
        prisma as never,
        notifications as never,
        realtimeMock() as never,
        storageMock() as never,
      );

      const name = 'Резюме — Пётр Сидоров.pdf';
      const files: {
        originalname: string;
        buffer: Buffer;
        mimetype: string;
      }[] = [];
      if (multipart) {
        const [Interceptor] = Reflect.getMetadata(
          INTERCEPTORS_METADATA,
          MessagesController.prototype.sendMessage,
        );
        const app = express();
        app.post('/', async (req, res) => {
          await new Interceptor().intercept(
            new ExecutionContextHost([req, res]),
            { handle: () => of(null) },
          );
          files.push(...(req as any).files);
          res.sendStatus(200);
        });
        await request(app)
          .post('/')
          .attach('files', Buffer.from('pdf'), name)
          .expect(200);
      }
      const result = await service.sendMessage(
        'candidate-1',
        UserRole.CANDIDATE,
        'conversation-1',
        {
          body: ' Здравствуйте ',
          clientMessageId: 'f53d9dad-0ee1-4fa2-9004-08e152aad14e',
        },
        files,
      );

      if (multipart) {
        expect(
          tx.message.create.mock.calls[0][0].data.attachments.create[0]
            .originalName,
        ).toBe(name);
      } else {
        expect(result).toBe(created);
      }
      expect(tx.message.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            body: 'Здравствуйте',
            senderId: 'candidate-1',
          }),
        }),
      );
      expect(notifications.enqueue).toHaveBeenCalledWith(
        tx,
        expect.objectContaining({
          userIds: ['employer-1'],
          type: NotificationType.NEW_MESSAGE,
        }),
      );
    },
  );

  it('marks only incoming messages in an accessible conversation as read', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 2 });
    const realtime = realtimeMock();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'candidate-1',
          role: UserRole.CANDIDATE,
          status: UserStatus.ACTIVE,
        }),
      },
      conversation: {
        findUnique: vi.fn().mockResolvedValue(applicationConversation()),
      },
      employerMember: {
        findMany: vi.fn().mockResolvedValue([{ userId: 'employer-1' }]),
      },
      message: { updateMany, count: vi.fn().mockResolvedValue(0) },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtime as never,
      storageMock() as never,
    );

    const result = await service.markRead(
      'candidate-1',
      UserRole.CANDIDATE,
      'conversation-1',
    );

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        conversationId: 'conversation-1',
        senderId: { not: 'candidate-1' },
        readAt: null,
      },
      data: { readAt: expect.any(Date) },
    });
    expect(result).toEqual({ updated: 2, unreadCount: 0 });
    expect(realtime.emitToUser).toHaveBeenCalledWith(
      'employer-1',
      'messages:read',
      expect.objectContaining({ readerId: 'candidate-1', updated: 2 }),
    );
  });

  it('does not emit read receipts when no incoming messages were updated', async () => {
    const realtime = realtimeMock();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'candidate-1',
          role: UserRole.CANDIDATE,
          status: UserStatus.ACTIVE,
        }),
      },
      conversation: {
        findUnique: vi.fn().mockResolvedValue(applicationConversation()),
      },
      employerMember: {
        findMany: vi.fn().mockResolvedValue([{ userId: 'employer-1' }]),
      },
      message: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        count: vi.fn().mockResolvedValue(0),
      },
    };
    const service = new MessagesService(
      prisma as never,
      notificationsMock() as never,
      realtime as never,
      storageMock() as never,
    );

    await service.markRead('candidate-1', UserRole.CANDIDATE, 'conversation-1');

    expect(realtime.emitToUser).not.toHaveBeenCalledWith(
      'employer-1',
      'messages:read',
      expect.anything(),
    );
    expect(realtime.emitToUser).toHaveBeenCalledWith(
      'candidate-1',
      'messages:unread_count',
      { count: 0 },
    );
  });
});

import {
  profileVisible,
  visibilitySelect,
} from '../candidate/profile-visibility.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { extname } from 'node:path';
import {
  EmployerMemberRole,
  NotificationType,
  Prisma,
  UserRole,
  UserStatus,
  VacancyStatus,
} from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import { StorageService } from '../storage/storage.service.js';
import { createStorageKey } from '../storage/storage-key.js';
import { normalizeUploadedFileName } from '../storage/uploaded-file.js';
import { ConversationListQueryDto } from './dto/conversation-list-query.dto.js';
import { MessageHistoryQueryDto } from './dto/message-history-query.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { MessageTemplateDto } from './dto/message-template.dto.js';

function visibleMessage<T extends { sender: { role: UserRole } }>(
  message: T,
  role: UserRole,
  hidden: boolean,
) {
  if (
    !hidden ||
    role !== UserRole.EMPLOYER ||
    message.sender.role !== UserRole.CANDIDATE
  )
    return message;
  return {
    ...message,
    sender: { ...message.sender, firstName: 'Кандидат', lastName: '' },
  };
}

const allowedEmployerMemberRoles = [
  EmployerMemberRole.OWNER,
  EmployerMemberRole.ADMIN,
  EmployerMemberRole.HR,
  EmployerMemberRole.RECRUITER,
];

const messageSenderSelect = {
  id: true,
  firstName: true,
  lastName: true,
  role: true,
} satisfies Prisma.UserSelect;

const messageReplyInclude = {
  sender: { select: messageSenderSelect },
} satisfies Prisma.MessageInclude;

const conversationListInclude = {
  application: {
    select: {
      id: true,
      status: true,
      candidateId: true,
      candidate: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          candidateProfile: { select: visibilitySelect },
        },
      },
      vacancy: {
        select: {
          id: true,
          title: true,
          status: true,
          employerId: true,
          employer: {
            select: {
              id: true,
              legalName: true,
              shortName: true,
              logoStorageKey: true,
            },
          },
        },
      },
    },
  },
  messages: {
    take: 1,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: {
      sender: { select: messageSenderSelect },
      replyTo: { include: messageReplyInclude },
    },
  },
} satisfies Prisma.ConversationInclude;

const conversationDetailInclude = {
  application: {
    select: {
      id: true,
      status: true,
      candidateId: true,
      candidate: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          candidateProfile: { select: visibilitySelect },
        },
      },
      vacancy: {
        select: {
          id: true,
          title: true,
          status: true,
          employerId: true,
          employer: {
            select: {
              id: true,
              legalName: true,
              shortName: true,
              logoStorageKey: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ConversationInclude;

type ActorContext = {
  userId: string;
  role: UserRole;
  employerIds: string[];
  employerMemberIds: string[];
};

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
    private readonly storage: StorageService,
  ) {}

  async listConversations(
    userId: string,
    role: UserRole,
    query: ConversationListQueryDto,
  ) {
    const actor = await this.getActorContext(userId, role);
    const where = this.conversationWhere(actor, query);
    const [conversations, total] = await this.prisma.$transaction([
      this.prisma.conversation.findMany({
        where,
        include: conversationListInclude,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.conversation.count({ where }),
    ]);

    const conversationIds = conversations.map(({ id }) => id);
    const unreadGroups = conversationIds.length
      ? await this.prisma.message.groupBy({
          by: ['conversationId'],
          where: {
            conversationId: { in: conversationIds },
            senderId: this.incomingSenderFilter(actor),
            readAt: null,
          },
          _count: { _all: true },
        })
      : [];
    const unreadByConversation = new Map(
      unreadGroups.map((group) => [group.conversationId, group._count._all]),
    );

    return {
      items: conversations.map((conversation) =>
        this.toConversationSummary(
          conversation,
          actor.role,
          unreadByConversation.get(conversation.id) ?? 0,
        ),
      ),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async getConversation(userId: string, role: UserRole, id: string) {
    const { conversation, actor, employerMemberIds, employerLastLoginAt } =
      await this.assertConversationAccess(userId, role, id);
    const detail = this.toConversationDetail(conversation, actor.role);
    if (actor.role !== UserRole.CANDIDATE) return detail;

    const logoStorageKey =
      conversation.application.vacancy.employer.logoStorageKey;
    const presence = await this.realtime.getPresence(employerMemberIds);
    const lastActiveAt =
      [presence.lastActiveAt, employerLastLoginAt?.toISOString() ?? null]
        .filter((value): value is string => value !== null)
        .sort((left, right) => Date.parse(right) - Date.parse(left))[0] ?? null;
    return {
      ...detail,
      otherParticipant: {
        ...detail.otherParticipant,
        logoUrl: logoStorageKey
          ? await this.storage.createDownloadUrl(logoStorageKey)
          : null,
        isOnline: presence.isOnline,
        lastActiveAt: presence.isOnline ? null : lastActiveAt,
      },
    };
  }

  async getMessages(
    userId: string,
    role: UserRole,
    conversationId: string,
    query: MessageHistoryQueryDto,
  ) {
    const { application } = await this.assertConversationAccess(
      userId,
      role,
      conversationId,
    );
    const where = { conversationId };
    const [descendingItems, total] = await this.prisma.$transaction([
      this.prisma.message.findMany({
        where,
        include: {
          sender: { select: messageSenderSelect },
          replyTo: { include: messageReplyInclude },
          attachments: true,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.message.count({ where }),
    ]);

    return {
      items: await Promise.all(
        descendingItems
          .reverse()
          .map(async (m) =>
            this.messageWithAttachmentUrls(
              visibleMessage(
                m,
                role,
                !profileVisible(application.candidate.candidateProfile),
              ),
            ),
          ),
      ),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async sendMessage(
    userId: string,
    role: UserRole,
    conversationId: string,
    dto: SendMessageDto,
    files: Array<{
      buffer?: Buffer;
      originalname?: string;
      mimetype?: string;
    }> = [],
  ) {
    const { conversation, participantIds, application } =
      await this.assertConversationAccess(userId, role, conversationId);
    const body = dto.body.trim();
    if (!body) {
      throw new BadRequestException({
        code: 'MESSAGE_EMPTY',
        message: 'Message cannot be empty',
      });
    }

    if (dto.replyToId) {
      const replyTarget = await this.prisma.message.findFirst({
        where: { id: dto.replyToId, conversationId },
        select: { id: true },
      });
      if (!replyTarget) {
        throw new NotFoundException({
          code: 'REPLY_MESSAGE_NOT_FOUND',
          message: 'Reply target message not found',
        });
      }
    }

    const attachments = files.map((file) => this.validateMessageFile(file));
    const uploadedKeys: string[] = [];
    for (const attachment of attachments) {
      const key = createStorageKey(
        'message',
        conversationId,
        attachment.extension,
      );
      await this.storage.putObject(
        key,
        attachment.buffer,
        attachment.mimeType,
        attachment.sizeBytes,
      );
      uploadedKeys.push(key);
    }

    const uniqueWhere = {
      conversationId_senderId_clientMessageId: {
        conversationId,
        senderId: userId,
        clientMessageId: dto.clientMessageId,
      },
    };
    const existing = await this.prisma.message.findUnique({
      where: uniqueWhere,
      include: {
        sender: { select: messageSenderSelect },
        replyTo: { include: messageReplyInclude },
        attachments: true,
      },
    });
    if (existing) {
      await Promise.all(
        uploadedKeys.map((key) => this.storage.deleteObject(key)),
      );
      return this.returnExisting(existing, body);
    }

    let message: Prisma.MessageGetPayload<{
      include: { sender: { select: typeof messageSenderSelect } };
    }>;
    try {
      message = await this.prisma.$transaction(async (tx) => {
        const created = await tx.message.create({
          data: {
            conversationId,
            senderId: userId,
            clientMessageId: dto.clientMessageId,
            body,
            replyToId: dto.replyToId,
            attachments: attachments.length
              ? {
                  create: attachments.map((attachment, index) => ({
                    storageKey: uploadedKeys[index],
                    originalName: attachment.originalName,
                    mimeType: attachment.mimeType,
                    sizeBytes: attachment.sizeBytes,
                  })),
                }
              : undefined,
          },
          include: {
            sender: { select: messageSenderSelect },
            replyTo: { include: messageReplyInclude },
            attachments: true,
          },
        });
        await tx.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        });
        await this.notifications.enqueue(tx, {
          eventKey: `message-created:${created.id}`,
          userIds: participantIds.filter(
            (participantId) => participantId !== userId,
          ),
          type: NotificationType.NEW_MESSAGE,
          title: 'Новое сообщение',
          message: `Вам пришло сообщение по отклику на вакансию «${application.vacancy.title}».`,
          data: {
            entityType: 'conversation',
            entityId: conversation.id,
            applicationId: application.id,
          },
        });
        return created;
      });
    } catch (error) {
      await Promise.all(
        uploadedKeys.map(async (key) => {
          try {
            await this.storage.deleteObject(key);
          } catch (cleanupError) {
            this.logger.warn(
              `Could not remove orphaned message attachment ${key}`,
              cleanupError instanceof Error ? cleanupError.stack : undefined,
            );
          }
        }),
      );
      if (this.isUniqueError(error)) {
        const duplicate = await this.prisma.message.findUnique({
          where: uniqueWhere,
          include: { sender: { select: messageSenderSelect } },
        });
        if (duplicate) return this.returnExisting(duplicate, body);
      }
      throw error;
    }

    await this.emitMessageToParticipants(
      participantIds,
      message,
      conversationId,
      !profileVisible(application.candidate.candidateProfile),
    );
    return attachments.length
      ? this.messageWithAttachmentUrls(message)
      : message;
  }

  private validateMessageFile(file: {
    buffer?: Buffer;
    originalname?: string;
    mimetype?: string;
  }) {
    const allowed = new Set([
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
    if (
      !file.buffer ||
      !file.originalname ||
      !file.mimetype ||
      !allowed.has(file.mimetype)
    )
      throw new BadRequestException(
        'Only PDF, DOCX, JPEG, PNG and WEBP files are allowed',
      );
    if (file.buffer.length === 0 || file.buffer.length > 20 * 1024 * 1024)
      throw new BadRequestException(
        'Attachment size must be between 1 byte and 20 MB',
      );
    const originalName = normalizeUploadedFileName(file.originalname);
    if (!originalName) throw new BadRequestException('File name is required');
    return {
      buffer: file.buffer,
      originalName,
      mimeType: file.mimetype,
      sizeBytes: file.buffer.length,
      extension: extname(originalName).toLowerCase().replace('.', ''),
    };
  }

  private async messageWithAttachmentUrls(message: any) {
    return {
      ...message,
      attachments: await Promise.all(
        (message.attachments ?? []).map(async (attachment: any) => ({
          id: attachment.id,
          originalName: attachment.originalName,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          fileUrl: await this.storage.createDownloadUrl(attachment.storageKey),
          downloadUrl: await this.storage.createDownloadUrl(
            attachment.storageKey,
            undefined,
            attachment.originalName,
          ),
        })),
      ),
    };
  }

  async unreadCount(userId: string, role: UserRole) {
    const actor = await this.getActorContext(userId, role);
    const count = await this.prisma.message.count({
      where: {
        conversation: {
          is: { application: { is: this.applicationWhere(actor) } },
        },
        senderId: this.incomingSenderFilter(actor),
        readAt: null,
      },
    });
    return { count };
  }

  async listTemplates(userId: string, role: UserRole) {
    const actor = await this.getActorContext(userId, role);
    if (role !== UserRole.EMPLOYER) throw new ForbiddenException();
    return this.prisma.employerMessageTemplate.findMany({
      where: { employerId: { in: actor.employerIds } },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createTemplate(
    userId: string,
    role: UserRole,
    dto: MessageTemplateDto,
  ) {
    const actor = await this.getActorContext(userId, role);
    if (role !== UserRole.EMPLOYER || actor.employerIds.length === 0)
      throw new ForbiddenException();
    return this.prisma.employerMessageTemplate.create({
      data: {
        employerId: actor.employerIds[0],
        createdById: userId,
        title: dto.title.trim(),
        body: dto.body.trim(),
      },
    });
  }

  async deleteTemplate(userId: string, role: UserRole, id: string) {
    const actor = await this.getActorContext(userId, role);
    if (role !== UserRole.EMPLOYER) throw new ForbiddenException();
    const template = await this.prisma.employerMessageTemplate.findFirst({
      where: { id, employerId: { in: actor.employerIds } },
    });
    if (!template) throw new NotFoundException('Template not found');
    await this.prisma.employerMessageTemplate.delete({ where: { id } });
    return { deleted: true };
  }

  async markRead(userId: string, role: UserRole, conversationId: string) {
    const { actor, participantIds } = await this.assertConversationAccess(
      userId,
      role,
      conversationId,
    );
    const result = await this.prisma.message.updateMany({
      where: {
        conversationId,
        senderId: this.incomingSenderFilter(actor),
        readAt: null,
      },
      data: { readAt: new Date() },
    });
    const unread = await this.unreadCount(userId, role);
    this.realtime.emitToUser(userId, 'messages:unread_count', unread);
    if (result.count > 0) {
      for (const participantId of participantIds) {
        if (participantId !== userId) {
          try {
            this.realtime.emitToUser(participantId, 'messages:read', {
              conversationId,
              readerId: userId,
              updated: result.count,
            });
          } catch (error) {
            this.logger.warn(
              `Read receipt for conversation ${conversationId} could not be pushed to participant ${participantId}`,
              error instanceof Error ? error.stack : undefined,
            );
          }
        }
      }
    }
    return { updated: result.count, unreadCount: unread.count };
  }

  private async getActorContext(
    userId: string,
    role: UserRole,
  ): Promise<ActorContext> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, status: true },
    });
    if (
      !user ||
      user.status !== UserStatus.ACTIVE ||
      user.role !== role ||
      (role !== UserRole.CANDIDATE && role !== UserRole.EMPLOYER)
    ) {
      throw new ForbiddenException({
        code: 'MESSAGES_ACCESS_DENIED',
        message: 'Messaging access denied',
      });
    }

    if (role === UserRole.CANDIDATE) {
      return {
        userId,
        role,
        employerIds: [],
        employerMemberIds: [],
      };
    }

    const memberships = await this.prisma.employerMember.findMany({
      where: {
        userId,
        memberRole: { in: allowedEmployerMemberRoles },
      },
      select: { employerId: true },
    });
    const employerIds = [
      ...new Set(memberships.map(({ employerId }) => employerId)),
    ];
    if (employerIds.length === 0) {
      return { userId, role, employerIds, employerMemberIds: [] };
    }
    const teamMembers = await this.prisma.employerMember.findMany({
      where: {
        employerId: { in: employerIds },
        memberRole: { in: allowedEmployerMemberRoles },
      },
      select: { userId: true },
    });
    return {
      userId,
      role,
      employerIds,
      employerMemberIds: [...new Set(teamMembers.map(({ userId: id }) => id))],
    };
  }

  private async assertConversationAccess(
    userId: string,
    role: UserRole,
    conversationId: string,
  ) {
    const actor = await this.getActorContext(userId, role);
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: conversationDetailInclude,
    });
    if (!conversation) throw this.conversationNotFound();

    const { application } = conversation;
    const employerId = application.vacancy.employerId;
    const members = await this.prisma.employerMember.findMany({
      where: {
        employerId,
        memberRole: { in: allowedEmployerMemberRoles },
      },
      select: {
        userId: true,
        user: { select: { lastLoginAt: true, status: true } },
      },
    });
    const employerMemberIds = members.map(({ userId: id }) => id);
    const employerLastLoginAt = members.reduce<Date | null>(
      (latest, member) =>
        member.user?.status === UserStatus.ACTIVE &&
        member.user.lastLoginAt &&
        (!latest || member.user.lastLoginAt > latest)
          ? member.user.lastLoginAt
          : latest,
      null,
    );
    const isCandidate =
      actor.role === UserRole.CANDIDATE && application.candidateId === userId;
    const isEmployerMember =
      actor.role === UserRole.EMPLOYER &&
      actor.employerIds.includes(employerId) &&
      employerMemberIds.includes(userId);
    if (!isCandidate && !isEmployerMember) {
      throw this.conversationNotFound();
    }

    return {
      conversation,
      actor: {
        ...actor,
        employerMemberIds:
          actor.role === UserRole.EMPLOYER
            ? employerMemberIds
            : actor.employerMemberIds,
      },
      employerMemberIds,
      employerLastLoginAt,
      application,
      participantIds: [
        ...new Set([application.candidateId, ...employerMemberIds]),
      ],
    };
  }

  private async emitMessageToParticipants(
    participantIds: string[],
    message: Prisma.MessageGetPayload<{
      include: { sender: { select: typeof messageSenderSelect } };
    }>,
    conversationId: string,
    hidden: boolean,
  ) {
    for (const participantId of participantIds) {
      try {
        const participant = await this.prisma.user.findUnique({
          where: { id: participantId },
          select: { role: true, status: true },
        });
        if (!participant || participant.status !== UserStatus.ACTIVE) continue;
        const unread = await this.unreadCount(participantId, participant.role);
        this.realtime.emitToUser(participantId, 'messages:new', {
          conversationId,
          message: visibleMessage(message, participant.role, hidden),
        });
        this.realtime.emitToUser(
          participantId,
          'messages:unread_count',
          unread,
        );
      } catch (error) {
        this.logger.warn(
          `Message ${message.id} was persisted but could not be pushed to participant ${participantId}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }
  }

  private toConversationSummary(
    conversation: Prisma.ConversationGetPayload<{
      include: typeof conversationListInclude;
    }>,
    role: UserRole,
    unreadCount: number,
  ) {
    const application = conversation.application;
    return {
      id: conversation.id,
      applicationId: application.id,
      applicationStatus: application.status,
      vacancyId: application.vacancy.id,
      vacancyTitle: application.vacancy.title,
      organizationName:
        application.vacancy.employer.shortName ??
        application.vacancy.employer.legalName,
      otherParticipant: this.otherParticipant(application, role),
      lastMessage: conversation.messages[0]
        ? visibleMessage(
            conversation.messages[0],
            role,
            !profileVisible(application.candidate.candidateProfile),
          )
        : null,
      unreadCount,
      updatedAt: conversation.updatedAt,
    };
  }

  private toConversationDetail(
    conversation: Prisma.ConversationGetPayload<{
      include: typeof conversationDetailInclude;
    }>,
    role: UserRole,
  ) {
    const application = conversation.application;
    return {
      id: conversation.id,
      applicationId: application.id,
      applicationStatus: application.status,
      vacancyId: application.vacancy.id,
      vacancyTitle: application.vacancy.title,
      organizationName:
        application.vacancy.employer.shortName ??
        application.vacancy.employer.legalName,
      vacancyStatus: application.vacancy.status,
      otherParticipant: this.otherParticipant(application, role),
    };
  }

  private otherParticipant(
    application: Prisma.ConversationGetPayload<{
      include: typeof conversationDetailInclude;
    }>['application'],
    role: UserRole,
  ) {
    if (role === UserRole.CANDIDATE) {
      return {
        id: application.vacancy.employer.id,
        displayName:
          application.vacancy.employer.shortName ??
          application.vacancy.employer.legalName,
        role: UserRole.EMPLOYER,
      };
    }
    const candidateName = !profileVisible(
      application.candidate.candidateProfile,
    )
      ? ''
      : [application.candidate.firstName, application.candidate.lastName]
          .filter(Boolean)
          .join(' ');
    return {
      id: application.candidate.id,
      displayName: candidateName || 'Кандидат',
      role: UserRole.CANDIDATE,
    };
  }

  private conversationWhere(
    actor: ActorContext,
    query?: ConversationListQueryDto,
  ): Prisma.ConversationWhereInput {
    const where: Prisma.ConversationWhereInput = {
      application: { is: this.applicationWhere(actor) },
    };
    const search = query?.search?.trim();
    if (search) {
      where.OR = [
        {
          application: {
            is: {
              vacancy: {
                is: { title: { contains: search, mode: 'insensitive' } },
              },
            },
          },
        },
        {
          application: {
            is: {
              vacancy: {
                is: {
                  employer: {
                    is: {
                      legalName: { contains: search, mode: 'insensitive' },
                    },
                  },
                },
              },
            },
          },
        },
        {
          application: {
            is: {
              vacancy: {
                is: {
                  employer: {
                    is: {
                      shortName: { contains: search, mode: 'insensitive' },
                    },
                  },
                },
              },
            },
          },
        },
        {
          application: {
            is: {
              candidate: {
                is: { firstName: { contains: search, mode: 'insensitive' } },
              },
            },
          },
        },
        {
          application: {
            is: {
              candidate: {
                is: { lastName: { contains: search, mode: 'insensitive' } },
              },
            },
          },
        },
      ];
    }
    if (query?.unreadOnly) {
      where.messages = {
        some: {
          senderId: this.incomingSenderFilter(actor),
          readAt: null,
        },
      };
    }
    return where;
  }

  private applicationWhere(actor: ActorContext): Prisma.ApplicationWhereInput {
    const activeVacancy = {
      status: { notIn: [VacancyStatus.CLOSED, VacancyStatus.ARCHIVED] },
    } satisfies Prisma.VacancyWhereInput;
    return actor.role === UserRole.CANDIDATE
      ? { candidateId: actor.userId, vacancy: { is: activeVacancy } }
      : {
          vacancy: {
            is: {
              employerId: { in: actor.employerIds },
              ...activeVacancy,
            },
          },
        };
  }

  private incomingSenderFilter(actor: ActorContext) {
    return actor.role === UserRole.CANDIDATE
      ? { not: actor.userId }
      : { notIn: actor.employerMemberIds };
  }

  private returnExisting(
    existing: Prisma.MessageGetPayload<{
      include: { sender: { select: typeof messageSenderSelect } };
    }>,
    body: string,
  ) {
    if (existing.body !== body) {
      throw new ConflictException({
        code: 'MESSAGE_IDEMPOTENCY_CONFLICT',
        message: 'clientMessageId was already used for a different message',
      });
    }
    return existing;
  }

  private isUniqueError(error: unknown) {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }

  private conversationNotFound() {
    return new NotFoundException({
      code: 'CONVERSATION_NOT_FOUND',
      message: 'Conversation not found',
    });
  }
}

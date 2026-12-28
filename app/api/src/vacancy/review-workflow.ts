import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserRole, VacancyStatus } from '../generated/prisma/client.js';
import {
  checklist,
  reasons,
  type RoundDto,
  type ReviewCommand,
  type ReassignDto,
  type ReasonDto,
  type PublishedDecision,
  type ChecklistDto,
  type NoteDto,
  type QuoteDto,
  type ResolveDto,
} from './dto/review-command.dto.js';

export const leaseMs = 30 * 60 * 1000;
type Actor = { sub: string; role: UserRole };
type Op =
  | 'START_MODERATION'
  | 'APPROVE'
  | 'REJECT'
  | 'RETURN_FOR_REVISION'
  | 'UNPUBLISH'
  | 'RELEASE'
  | 'REASSIGN';
type Tx = Prisma.TransactionClient;
type Stamp = {
  id: string;
  version: number;
  assignedToId: string | null;
  leaseUntil: Date | null;
};
export function owns(r: Stamp, actorId: string) {
  return (
    r.assignedToId === actorId &&
    !!r.leaseUntil &&
    r.leaseUntil.getTime() > Date.now()
  );
}
function conflict(status: string, r?: Stamp | null): never {
  throw new ConflictException({
    code: 'MODERATION_CONFLICT',
    message: 'Состояние проверки изменилось. Обновите карточку.',
    current: {
      status,
      round: r
        ? {
            id: r.id,
            version: r.version,
            assignedToId: r.assignedToId,
            leaseUntil: r.leaseUntil,
          }
        : null,
    },
  });
}
function invalid(message: string): never {
  throw new BadRequestException({ code: 'MODERATION_INVALID_INPUT', message });
}
async function locked(tx: Tx, id: string) {
  // Serialize all moderation operations in vacancy -> round order, including retries.
  await tx.$queryRaw`SELECT id FROM vacancies WHERE id=${id} FOR UPDATE`;
  const v = await tx.vacancy.findUnique({
    where: { id },
    include: {
      employer: { select: { members: { select: { userId: true } } } },
    },
  });
  if (!v) throw new NotFoundException('Вакансия не найдена');
  const r = await tx.moderationRound.findFirst({
    where: { vacancyId: id },
    orderBy: { number: 'desc' },
  });
  return { v, r };
}
export async function transition(
  tx: Tx,
  actor: Actor,
  id: string,
  action: Op,
  dto: ReviewCommand | ReasonDto | PublishedDecision | ReassignDto,
) {
  const { sub, role } = actor;
  if (
    (role !== 'ADMIN' && role !== 'MODERATOR') ||
    (action === 'REASSIGN' && role !== 'ADMIN')
  )
    throw new ForbiddenException();
  const { v, r } = await locked(tx, id);
  const status = v.status;
  const comment = 'comment' in dto ? dto.comment.trim() : undefined;
  const codes = 'reasons' in dto ? dto.reasons : [];
  const target = 'assigneeId' in dto ? dto.assigneeId : undefined;
  const prior = await tx.vacancyModerationAudit.findUnique({
    where: { requestId: dto.requestId },
  });
  if (prior) {
    const saved = prior.reasons as { code: string }[] | null;
    if (
      prior.actorId !== sub ||
      prior.action !== action ||
      prior.vacancyId !== id ||
      ('roundId' in dto && prior.roundId !== dto.roundId) ||
      (prior.comment ?? undefined) !== comment ||
      JSON.stringify(saved?.map((x) => x.code) ?? []) !==
        JSON.stringify(target ? [target] : codes)
    )
      conflict(status, r);
    return { result: { id, status, updatedAt: v.updatedAt }, event: null };
  }
  if (
    (action === 'RETURN_FOR_REVISION' || action === 'UNPUBLISH') &&
    process.env.MODERATION_DECISIONS_ENABLED !== 'true'
  )
    throw new ForbiddenException('Расширенные решения отключены');
  const catalog =
    action === 'REJECT' ||
    action === 'RETURN_FOR_REVISION' ||
    action === 'UNPUBLISH'
      ? reasons[action]
      : undefined;
  if ((catalog || target) && (!comment || comment.length < 3))
    invalid('Укажите пояснение');
  const labels: Record<string, string> = catalog ?? {};
  if (
    catalog &&
    (!codes.length || codes.some((c) => !Object.hasOwn(labels, c)))
  )
    invalid('Проверьте причины решения');
  const details = codes.map((code) => ({ code, label: labels[code] }));
  const now = new Date(),
    until = new Date(+now + leaseMs);
  let next: VacancyStatus;
  let patch: Prisma.ModerationRoundUncheckedUpdateInput | undefined;
  const correction = action === 'RETURN_FOR_REVISION' && 'updatedAt' in dto;
  if (action === 'UNPUBLISH' || correction) {
    if (
      status !== (correction ? 'UNPUBLISHED' : 'PUBLISHED') ||
      !('updatedAt' in dto) ||
      +new Date(dto.updatedAt) !== +v.updatedAt
    )
      conflict(status, r);
    next = correction ? 'REJECTED' : 'UNPUBLISHED';
  } else {
    if (
      !['PENDING_MODERATION', 'MODERATION'].includes(status) ||
      !r ||
      r.finishedAt ||
      !('roundId' in dto) ||
      r.id !== dto.roundId
    )
      conflict(status, r);
    if (
      action === 'START_MODERATION' &&
      status === 'MODERATION' &&
      owns(r, sub)
    )
      return { result: { id, status, updatedAt: v.updatedAt }, event: null };
    if (dto.version !== r.version) conflict(status, r);
    if (action === 'START_MODERATION' || action === 'REASSIGN') {
      if (
        action === 'START_MODERATION' &&
        status === 'MODERATION' &&
        r.leaseUntil &&
        r.leaseUntil > now
      )
        conflict(status, r);
      if (action === 'REASSIGN') {
        if (!target || status !== 'MODERATION' || target === r.assignedToId)
          invalid('Выберите другого модератора');
        const assignee = await tx.user.findFirst({
          where: {
            id: target,
            status: 'ACTIVE',
            role: { in: ['ADMIN', 'MODERATOR'] },
          },
          select: { id: true },
        });
        if (!assignee) invalid('Исполнитель недоступен');
        details.push({ code: target, label: 'Новый исполнитель' });
      }
      next = 'MODERATION';
      patch = {
        assignedToId: target ?? sub,
        startedAt: now,
        leaseUntil: until,
        answers: [],
      };
    } else {
      if (status !== 'MODERATION' || !owns(r, sub)) conflict(status, r);
      if (action === 'RELEASE') {
        next = 'PENDING_MODERATION';
        patch = {
          assignedToId: null,
          leaseUntil: null,
          startedAt: null,
          answers: [],
        };
      } else {
        if (action === 'APPROVE') {
          const answers = r.answers;
          if (
            r.checklistVersion !== 1 ||
            !Array.isArray(answers) ||
            !checklist.every((key) => answers.includes(key))
          )
            invalid('Завершите чек-лист');
          const unresolved = await tx.moderationIssue.count({
            where: {
              round: { vacancyId: id, number: r.number - 1 },
              visibleToEmployer: true,
              OR: [{ resolved: null }, { resolved: false }],
            },
          });
          if (unresolved) invalid('Проверьте замечания предыдущего раунда');
        }
        next = action === 'APPROVE' ? 'PUBLISHED' : 'REJECTED';
        patch = { finishedAt: now, leaseUntil: null, outcome: action };
      }
    }
  }
  const updated = await tx.vacancy.update({
    where: { id, status, updatedAt: v.updatedAt },
    data: {
      status: next,
      ...(catalog
        ? { moderationComment: comment }
        : action === 'APPROVE'
          ? { moderationComment: null, publishedAt: now, closedAt: null }
          : {}),
    },
    select: { id: true, status: true, updatedAt: true },
  });
  if (patch && r)
    await tx.moderationRound.update({
      where: {
        id: r.id,
        version: r.version,
        finishedAt: null,
        assignedToId: r.assignedToId,
      },
      data: { ...patch, version: { increment: 1 } },
    });
  const audit = await tx.vacancyModerationAudit.create({
    data: {
      requestId: dto.requestId,
      createdAt: now,
      roundId: r?.id,
      vacancyId: id,
      actorId: sub,
      actorRole: role,
      action,
      fromStatus: status,
      toStatus: next,
      comment,
      reasons: details,
    },
  });
  return { result: updated, event: { audit, v, comment } };
}

type Edit =
  | { op: 'renew'; data: RoundDto }
  | { op: 'checklist'; data: ChecklistDto }
  | { op: 'note'; data: NoteDto }
  | { op: 'quote'; data: QuoteDto }
  | { op: 'resolve'; data: ResolveDto; issueId: string };
export async function editReview(
  tx: Tx,
  id: string,
  actor: string,
  edit: Edit,
) {
  const { v, r } = await locked(tx, id);
  if (
    !r ||
    v.status !== 'MODERATION' ||
    r.finishedAt ||
    r.id !== edit.data.roundId ||
    r.version !== edit.data.version ||
    !owns(r, actor)
  )
    conflict(v.status, r);
  const leaseUntil = new Date(Date.now() + leaseMs);
  if (edit.op === 'note') {
    const { body, noteVersion } = edit.data;
    const existing = await tx.moderationNote.findUnique({
      where: { roundId_authorId: { roundId: r.id, authorId: actor } },
    });
    if ((existing?.version ?? 0) !== noteVersion)
      throw new ConflictException({
        code: 'NOTE_CONFLICT',
        message: 'Заметка изменена в другой вкладке',
        current: { version: existing?.version ?? 0 },
      });
    return existing
      ? tx.moderationNote.update({
          where: { id: existing.id, version: noteVersion },
          data: { body, version: { increment: 1 } },
        })
      : tx.moderationNote.create({
          data: { roundId: r.id, authorId: actor, body },
        });
  }
  if (edit.op === 'quote') {
    const { field, quote, startOffset, endOffset, comment, visibleToEmployer } =
      edit.data;
    const text = (r.snapshot as Prisma.JsonObject | null)?.[field];
    if (
      typeof text !== 'string' ||
      endOffset > text.length ||
      text.slice(startOffset, endOffset) !== quote ||
      !quote.trim() ||
      comment.trim().length < 3
    )
      invalid('Проверьте фрагмент и комментарий');
    await tx.moderationIssue.create({
      data: {
        roundId: r.id,
        authorId: actor,
        field,
        quote,
        startOffset,
        endOffset,
        comment: comment.trim(),
        visibleToEmployer: visibleToEmployer ?? false,
      },
    });
  }
  if (edit.op === 'resolve') {
    const updated = await tx.moderationIssue.updateMany({
      where: {
        id: edit.issueId,
        visibleToEmployer: true,
        round: { vacancyId: id, number: r.number - 1 },
      },
      data: { resolved: edit.data.resolved },
    });
    if (updated.count !== 1)
      invalid('Замечание не относится к предыдущей версии');
  }
  return tx.moderationRound.update({
    where: {
      id: r.id,
      version: r.version,
      assignedToId: actor,
      finishedAt: null,
    },
    data: {
      leaseUntil,
      ...(edit.op === 'renew' ? {} : { version: { increment: 1 } }),
      ...(edit.op === 'checklist' ? { answers: edit.data.answers } : {}),
    },
    select: { id: true, version: true, leaseUntil: true, answers: true },
  });
}

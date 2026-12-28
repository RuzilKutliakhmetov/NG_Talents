import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isDeepStrictEqual } from 'node:util';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  bounds,
  groups,
  ModerationQueueQueryDto,
  PageQuery,
  HistoryQuery,
  PeriodQuery,
  CompanyQuery,
  VersionsQuery,
} from './dto/moderation-queue-query.dto.js';

const user = { id: true, firstName: true, lastName: true } as const;
const reviewActions = ['APPROVE', 'RETURN_FOR_REVISION', 'REJECT'] as const;
const company = {
  id: true,
  legalName: true,
  shortName: true,
  inn: true,
  verificationStatus: true,
  verifiedAt: true,
  createdAt: true,
  logoStorageKey: true,
} as const;
const summary = {
  moderationAudits: {
    where: {
      action: { in: ['APPROVE', 'REJECT', 'RETURN_FOR_REVISION', 'UNPUBLISH'] },
    },
    select: { action: true, createdAt: true, roundId: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 1,
  },
  id: true,
  title: true,
  status: true,
  employerId: true,
  locationCity: true,
  locationRegion: true,
  employmentType: true,
  salaryMin: true,
  salaryMax: true,
  currency: true,
  createdAt: true,
  updatedAt: true,
  employer: { select: company },
} satisfies Prisma.VacancySelect;
const round = {
  id: true,
  number: true,
  legacy: true,
  submittedAt: true,
  startedAt: true,
  finishedAt: true,
  assignedTo: { select: user },
  leaseUntil: true,
  version: true,
  outcome: true,
} as const;
const audit = {
  id: true,
  vacancyId: true,
  roundId: true,
  actorRole: true,
  actor: { select: user },
  action: true,
  fromStatus: true,
  toStatus: true,
  reasons: true,
  comment: true,
  createdAt: true,
  vacancy: {
    select: {
      title: true,
      employer: { select: { id: true, shortName: true, legalName: true } },
    },
  },
} as const;
const page = (q: PageQuery) => ({
  skip: (q.page - 1) * q.limit,
  take: q.limit,
});
const meta = (q: PageQuery, total: number) => ({
  page: q.page,
  limit: q.limit,
  total,
  totalPages: Math.ceil(total / q.limit),
});
const consistency = {
  isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
};
const unavailable = ['professionalArea', 'priority', 'complaints'];
const warningsSelect = {
  hintsVersion: true,
  hints: {
    select: { type: true, severity: true, message: true, field: true },
    orderBy: [{ severity: 'asc' }, { field: 'asc' }, { type: 'asc' }],
  },
} satisfies Prisma.ModerationRoundSelect;
function withWarnings<
  T extends { hintsVersion: number | null; hints: unknown[] },
>(row: T | undefined) {
  if (!row) return { round: null, warnings: null };
  const { hintsVersion, hints, ...round } = row;
  return { round, warnings: hintsVersion == null ? null : hints };
}
const active = Prisma.sql`v.status IN ('MODERATION','PENDING_MODERATION')`;
function selection(q: ModerationQueueQueryDto) {
  const { gte, lt } = bounds(q),
    term = q.search?.trim();
  if (
    q.scope !== 'all' &&
    q.status &&
    !['MODERATION', 'PENDING_MODERATION'].includes(q.status)
  )
    throw new BadRequestException(
      'Укажите scope=all для просмотра вне очереди',
    );
  const where = [Prisma.sql`v.status <> 'DRAFT'`];
  if (q.scope !== 'all') where.push(active);
  if (q.status) where.push(Prisma.sql`v.status::text=${q.status}`);
  if (q.locationRegion)
    where.push(Prisma.sql`v."locationRegion"::text=${q.locationRegion}`);
  if (q.employmentType)
    where.push(Prisma.sql`v."employmentType"::text=${q.employmentType}`);
  if (q.employerId) where.push(Prisma.sql`v."employerId"=${q.employerId}`);
  if (gte)
    where.push(
      Prisma.sql`r."submittedAt">=(${gte}::timestamptz AT TIME ZONE 'UTC')`,
    );
  if (lt)
    where.push(
      Prisma.sql`r."submittedAt"<(${lt}::timestamptz AT TIME ZONE 'UTC')`,
    );
  if (term)
    where.push(
      Prisma.sql`(strpos(lower(v.id),lower(${term}))>0 OR strpos(lower(v.title),lower(${term}))>0 OR strpos(lower(e."legalName"),lower(${term}))>0 OR strpos(lower(e."shortName"),lower(${term}))>0)`,
    );
  const cte = Prisma.sql`WITH pool AS (
 SELECT v.id,v.status,r."assignedToId",r."leaseUntil", ${active} AS active,r."submittedAt" AS arrival,
 CASE WHEN ${active} THEN CASE WHEN r.number>1 THEN 'REPEAT' ELSE 'FIRST' END
 WHEN v.status='REJECTED' AND (r.outcome='RETURN_FOR_REVISION' OR
 (SELECT a.action FROM vacancy_moderation_audits a WHERE a."vacancyId"=v.id ORDER BY a."createdAt" DESC,a.id DESC LIMIT 1)='RETURN_FOR_REVISION') THEN 'REVISION'
 ELSE v.status::text END AS bucket
 FROM vacancies v JOIN employers e ON e.id=v."employerId"
 LEFT JOIN LATERAL (SELECT number,outcome,"assignedToId","leaseUntil","submittedAt" FROM moderation_rounds WHERE "vacancyId"=v.id ORDER BY number DESC LIMIT 1) r ON true
 WHERE ${Prisma.join(where, ' AND ')}
 ), filtered AS (SELECT * FROM pool ${q.group ? Prisma.sql`WHERE bucket=${q.group}` : Prisma.empty})`;
  const order = Prisma.sql`active DESC,arrival ${q.direction === 'desc' ? Prisma.sql`DESC` : Prisma.sql`ASC`} NULLS LAST,id ASC`;
  return { cte, order };
}
type Slice = { ids: string[]; counts: Record<string, number> };
function actions(
  status: string,
  r: { assignedTo: { id: string } | null; leaseUntil: Date | null } | undefined,
  actorId?: string,
) {
  const enabled = process.env.MODERATION_DECISIONS_ENABLED === 'true';
  if (status === 'PUBLISHED' && enabled) return ['UNPUBLISH'];
  if (status === 'UNPUBLISHED' && enabled) return ['RETURN_FOR_REVISION'];
  if (!r) return [];
  if (
    status === 'PENDING_MODERATION' ||
    (status === 'MODERATION' &&
      (!r.leaseUntil || r.leaseUntil.getTime() <= Date.now()))
  )
    return ['START_MODERATION'];
  if (status !== 'MODERATION' || !actorId || r.assignedTo?.id !== actorId)
    return [];
  return [
    'APPROVE',
    'REJECT',
    'RELEASE',
    'RENEW',
    ...(enabled ? ['RETURN_FOR_REVISION'] : []),
  ];
}
function reviewState(
  status: string,
  current?: { number: number; outcome: string | null },
  decision?: string,
) {
  if (status === 'PENDING_MODERATION' || status === 'MODERATION')
    return (current?.number ?? 1) > 1 ? 'REPEAT' : 'FIRST';
  return status === 'REJECTED' &&
    (current?.outcome === 'RETURN_FOR_REVISION' ||
      decision === 'RETURN_FOR_REVISION')
    ? 'REVISION'
    : status;
}
function missing() {
  return new NotFoundException('Вакансия не найдена');
}
@Injectable()
export class ModerationReadService {
  constructor(private readonly db: PrismaService) {}
  list(q: ModerationQueueQueryDto, actorId?: string) {
    const { cte, order } = selection(q);
    return this.db.$transaction(async (tx) => {
      const [data] = await tx.$queryRaw<Slice[]>`${cte}
 SELECT ARRAY(SELECT id FROM filtered ORDER BY ${order} LIMIT ${q.limit} OFFSET ${page(q).skip}) AS ids,
 COALESCE((SELECT jsonb_object_agg(bucket,n) FROM (SELECT bucket,count(*) n FROM pool GROUP BY bucket) totals),'{}'::jsonb) AS counts`;
      const counts = Object.fromEntries(
        groups.map((g) => [g, data.counts[g] ?? 0]),
      );
      const all = Object.values(counts).reduce((a, b) => a + b, 0);
      const rows = await tx.vacancy.findMany({
        where: { id: { in: data.ids } },
        select: {
          ...summary,
          moderationRounds: {
            take: 1,
            orderBy: { number: 'desc' },
            select: { ...round, ...warningsSelect },
          },
        },
      });
      const items = data.ids.map((id) => {
        const { moderationRounds, moderationAudits, ...v } = rows.find(
          (x) => x.id === id,
        )!;
        return {
          ...v,
          group: reviewState(
            v.status,
            moderationRounds[0],
            moderationAudits[0]?.action,
          ),
          lastDecision: moderationAudits[0] ?? null,
          ...withWarnings(moderationRounds[0]),
          availableActions: actions(v.status, moderationRounds[0], actorId),
        };
      });
      return {
        items,
        counts: { ...counts, ALL: all },
        meta: meta(q, q.group ? counts[q.group] : all),
        unavailable,
      };
    }, consistency);
  }
  async neighbors(id: string, q: ModerationQueueQueryDto, actorId?: string) {
    const { cte, order } = selection(q);
    const [row] = await this.db.$queryRaw<
      {
        nextAvailableId: string | null;
        previousId: string | null;
        nextId: string | null;
        position: number;
        total: number;
      }[]
    >`${cte}, ranked AS (
 SELECT id,status,active,arrival,"assignedToId","leaseUntil",lag(id) OVER w AS "previousId",lead(id) OVER w AS "nextId",(row_number() OVER w)::int AS position,(count(*) OVER ())::int AS total FROM filtered WINDOW w AS (ORDER BY ${order}))
 SELECT id,"previousId","nextId",position,total,
 (SELECT n.id FROM ranked n WHERE n.active AND n.arrival IS NOT NULL AND n.id<>ranked.id
 AND (n.status='PENDING_MODERATION' OR n."leaseUntil" IS NULL OR n."leaseUntil" <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') OR n."assignedToId"=${actorId ?? null})
 ORDER BY (n.position<=ranked.position),n.position LIMIT 1) AS "nextAvailableId"
 FROM ranked WHERE id=${id}`;
    if (!row) throw missing();
    return row;
  }
  async detail(id: string, actorId: string) {
    return this.db.$transaction(async (tx) => {
      const v = await tx.vacancy.findFirst({
        where: { id, status: { not: 'DRAFT' } },
        select: {
          ...summary,
          moderationAudits: {
            ...summary.moderationAudits,
            select: {
              ...summary.moderationAudits.select,
              actor: { select: user },
            },
          },
          createdBy: { select: { ...user, email: true } },
          description: true,
          requirementsText: true,
          conditions: true,
          responsibilities: true,
          locationAddress: true,
          schedule: true,
          workFormat: true,
          medicalInsurance: true,
          housingProvided: true,
          travelProvided: true,
          flightProvided: true,
          salaryGross: true,
          moderationComment: true,
          publishedAt: true,
          closedAt: true,
          expiresAt: true,
          requirements: { orderBy: { sortOrder: 'asc' } },
          certifications: true,
          moderationRounds: {
            take: 1,
            orderBy: { number: 'desc' },
            select: {
              ...round,
              ...warningsSelect,
              submittedBy: { select: user },
              employerReply: true,
              answers: true,
              checklistVersion: true,
              issues: { orderBy: { createdAt: 'asc' } },
              notes: {
                where: { authorId: actorId },
                select: {
                  id: true,
                  body: true,
                  version: true,
                  updatedAt: true,
                },
              },
            },
          },
        },
      });
      if (!v) throw missing();
      const { moderationRounds, moderationAudits, ...fields } = v;
      const [employer] = await this.companyStats(tx, [v.employer]);
      const current = moderationRounds[0];
      const previousIssues =
        current && current.number > 1
          ? await tx.moderationIssue.findMany({
              where: {
                round: { vacancyId: id, number: current.number - 1 },
                visibleToEmployer: true,
              },
              orderBy: { createdAt: 'asc' },
            })
          : [];
      return {
        previousIssues,
        ...fields,
        group: reviewState(
          v.status,
          moderationRounds[0],
          moderationAudits[0]?.action,
        ),
        lastDecision: moderationAudits[0] ?? null,
        employer,
        ...withWarnings(moderationRounds[0]),
        availableActions: actions(v.status, moderationRounds[0], actorId),
        unavailable,
      };
    }, consistency);
  }
  versions(id: string, q: VersionsQuery) {
    if (
      (q.base === undefined) !== (q.target === undefined) ||
      (q.base !== undefined && q.base >= q.target!)
    )
      throw new BadRequestException('Укажите два раунда в порядке возрастания');
    return this.db.$transaction(async (tx) => {
      if (
        !(await tx.vacancy.findFirst({
          where: { id, status: { not: 'DRAFT' } },
          select: { id: true },
        }))
      )
        throw missing();
      const where = { vacancyId: id };
      const items = await tx.moderationRound.findMany({
        where,
        select: {
          ...round,
          employerReply: true,
          submittedBy: { select: user },
        },
        orderBy: { number: 'desc' },
        ...page(q),
      });
      const total = await tx.moderationRound.count({ where });
      const versions = await tx.moderationRound.findMany({
        where: {
          ...where,
          ...(q.roundId
            ? { id: q.roundId }
            : q.base
              ? { number: { in: [q.base, q.target!] } }
              : {}),
        },
        orderBy: { number: 'desc' },
        take: 2,
        select: {
          number: true,
          snapshot: true,
          submittedAt: true,
          employerReply: true,
          submittedBy: { select: user },
          issues: { orderBy: { createdAt: 'asc' } },
        },
      });
      if (q.roundId && !versions.length) throw missing();
      if (q.base && versions.length !== 2)
        throw new NotFoundException('Версия не найдена');
      const [target, base] = versions;
      const a = base?.snapshot as Prisma.JsonObject | null,
        b = target?.snapshot as Prisma.JsonObject | null;
      const changedFields =
        a && b
          ? [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
              (k) => !isDeepStrictEqual(a[k], b[k]),
            )
          : null;
      return {
        items,
        meta: meta(q, total),
        base: base ?? null,
        target: target ?? null,
        changedFields,
      };
    }, consistency);
  }
  private async companyStats<T extends { id: string }>(
    tx: Prisma.TransactionClient,
    rows: T[],
  ) {
    const employerId = { in: rows.map((r) => r.id) };
    const visibleCounts = await tx.vacancy.groupBy({
      by: ['employerId'],
      where: { employerId, status: { not: 'DRAFT' } },
      _count: true,
    });
    const activeCounts = await tx.vacancy.groupBy({
      by: ['employerId'],
      where: { employerId, status: 'PUBLISHED' },
      _count: true,
    });
    const rejected = await tx.vacancy.groupBy({
      by: ['employerId'],
      where: {
        employerId,
        OR: [
          { moderationAudits: { some: { action: 'REJECT' } } },
          { moderationRounds: { some: { outcome: 'REJECT' } } },
          {
            status: 'REJECTED',
            moderationRounds: { none: {} },
            moderationAudits: { none: { action: 'RETURN_FOR_REVISION' } },
          },
        ],
      },
      _count: true,
    });
    return rows.map((r) => ({
      ...r,
      active: activeCounts.find((x) => x.employerId === r.id)?._count ?? 0,
      visible: visibleCounts.find((x) => x.employerId === r.id)?._count ?? 0,
      previouslyRejected:
        rejected.find((x) => x.employerId === r.id)?._count ?? 0,
      complaints: null,
    }));
  }
  companies(q: CompanyQuery) {
    const term = q.search?.trim();
    const match = { contains: term, mode: 'insensitive' as const };
    const where: Prisma.EmployerWhereInput = {
      verificationStatus: q.verificationStatus,
      ...(term
        ? {
            OR: [
              { inn: match },
              { legalName: match },
              { shortName: match },
              { id: match },
            ],
          }
        : {}),
    };
    return this.db.$transaction(async (tx) => {
      const rows = await tx.employer.findMany({
        where,
        select: company,
        orderBy: [{ legalName: 'asc' }, { id: 'asc' }],
        ...page(q),
      });
      return {
        items: await this.companyStats(tx, rows),
        meta: meta(q, await tx.employer.count({ where })),
      };
    }, consistency);
  }
  employer(id: string) {
    return this.db.$transaction(async (tx) => {
      const row = await tx.employer.findUnique({
        where: { id },
        select: {
          ...company,
          address: true,
          website: true,
          description: true,
          email: true,
          phone: true,
        },
      });
      if (!row) throw new NotFoundException('Компания не найдена');
      return (await this.companyStats(tx, [row]))[0];
    }, consistency);
  }
  history(q: HistoryQuery) {
    const where: Prisma.VacancyModerationAuditWhereInput = {
      createdAt: bounds(q),
      actorId: q.actorId,
      action:
        q.action ??
        (q.reviewsOnly === 'true'
          ? { in: [...reviewActions] }
          : q.decisionsOnly === 'true'
            ? { in: ['APPROVE', 'REJECT', 'RETURN_FOR_REVISION', 'UNPUBLISH'] }
            : undefined),
      vacancyId: q.vacancyId,
      vacancy: { employerId: q.employerId, status: { not: 'DRAFT' } },
    };
    return this.db.$transaction(async (tx) => {
      const items = await tx.vacancyModerationAudit.findMany({
        where,
        select: audit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...page(q),
      });
      return {
        items: await this.eventTitles(tx, items),
        meta: meta(q, await tx.vacancyModerationAudit.count({ where })),
      };
    }, consistency);
  }

  private async eventTitles<
    T extends { roundId: string | null; vacancy: { title: string } },
  >(tx: Prisma.TransactionClient, items: T[]) {
    const ids = items.flatMap((item) => (item.roundId ? [item.roundId] : []));
    if (!ids.length) return items;
    const rows = await tx.$queryRaw<
      { id: string; title: string | null }[]
    >`SELECT id,snapshot->>'title' AS title FROM moderation_rounds WHERE id IN (${Prisma.join(ids)})`;
    const titles = new Map(rows.map((row) => [row.id, row.title]));
    return items.map((item) => ({
      ...item,
      vacancy: {
        ...item.vacancy,
        title: titles.get(item.roundId ?? '') || item.vacancy.title,
      },
    }));
  }

  private async queueSummary(tx: Prisma.TransactionClient) {
    const { cte, order } = selection({ scope: 'queue', page: 1, limit: 5 });
    const [queue] = await tx.$queryRaw<
      { first: number; repeat: number; oldest: string[] }[]
    >`${cte}
 SELECT (count(*) FILTER(WHERE bucket='FIRST'))::int AS first,(count(*) FILTER(WHERE bucket='REPEAT'))::int AS repeat,
 ARRAY(SELECT id FROM filtered ORDER BY ${order} LIMIT 5) oldest FROM pool`;
    const oldest = await tx.vacancy.findMany({
      where: { id: { in: queue.oldest } },
      select: {
        ...summary,
        moderationRounds: {
          take: 1,
          orderBy: { number: 'desc' },
          select: round,
        },
      },
    });
    return { queue, oldest };
  }

  dashboard(q: PeriodQuery) {
    const now = Date.now();
    const local = now + 5 * 3600000;
    const today = new Date(local).toISOString().slice(0, 10);
    const dates = {
      from:
        q.from ??
        q.to ??
        new Date(local - 6 * 86400000).toISOString().slice(0, 10),
      to: q.to ?? today,
    };
    const period = bounds(dates);
    const days = (Date.parse(dates.to) - Date.parse(dates.from)) / 86400000 + 1;
    if (days > 366)
      throw new BadRequestException('Выберите период до 366 дней');
    return this.db.$transaction(async (tx) => {
      const { queue, oldest } = await this.queueSummary(tx);
      const daily = await tx.$queryRaw<
        { day: string; published: number; returned: number; rejected: number }[]
      >`
        WITH days AS (SELECT ${dates.from}::date + n AS d FROM generate_series(0,${days}::int-1) n),
        decisions AS (
          SELECT (a."createdAt"+interval '5 hours')::date AS d,
            count(*) FILTER (WHERE a.action='APPROVE')::int AS published,
            count(*) FILTER (WHERE a.action='RETURN_FOR_REVISION')::int AS returned,
            count(*) FILTER (WHERE a.action='REJECT')::int AS rejected
          FROM vacancy_moderation_audits a JOIN vacancies v ON v.id=a."vacancyId"
          WHERE v.status <> 'DRAFT' AND a.action IN ('APPROVE','REJECT','RETURN_FOR_REVISION')
          AND a."createdAt">=(${period.gte}::timestamptz AT TIME ZONE 'UTC')
          AND a."createdAt"<(${period.lt}::timestamptz AT TIME ZONE 'UTC')
          GROUP BY 1)
        SELECT to_char(days.d,'YYYY-MM-DD') AS day, coalesce(published,0) AS published,
          coalesce(returned,0) AS returned, coalesce(rejected,0) AS rejected
        FROM days LEFT JOIN decisions USING (d) ORDER BY days.d`;
      const [metrics] = await tx.$queryRaw<
        {
          published: number;
          returned: number;
          rejected: number;
          averageSeconds: number | null;
        }[]
      >`
        SELECT count(*) FILTER (WHERE a.action='APPROVE')::int AS published,
          count(*) FILTER (WHERE a.action='RETURN_FOR_REVISION')::int AS returned,
          count(*) FILTER (WHERE a.action='REJECT')::int AS rejected,
          avg(extract(epoch from (r."finishedAt"-r."submittedAt"))) FILTER (WHERE r."submittedAt"<=r."finishedAt" AND NOT r.legacy)::float8 AS "averageSeconds"
        FROM vacancy_moderation_audits a JOIN vacancies v ON v.id=a."vacancyId"
        LEFT JOIN moderation_rounds r ON r.id=a."roundId"
        WHERE v.status<>'DRAFT' AND a.action IN ('APPROVE','REJECT','RETURN_FOR_REVISION')`;
      const recent = await tx.vacancyModerationAudit.findMany({
        where: {
          createdAt: period,
          action: { in: [...reviewActions] },
          vacancy: { status: { not: 'DRAFT' } },
        },
        select: audit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 4,
      });
      return {
        now,
        today,
        metrics,
        period: dates,
        first: queue.first,
        repeat: queue.repeat,
        daily,
        recent: await this.eventTitles(tx, recent),
        oldest: queue.oldest.slice(0, 4).map((id) => {
          const v = oldest.find((row) => row.id === id)!;
          return {
            id,
            title: v.title,
            company: v.employer.shortName || v.employer.legalName,
            group: reviewState(v.status, v.moderationRounds[0]),
            submittedAt: v.moderationRounds[0]?.submittedAt ?? null,
          };
        }),
      };
    }, consistency);
  }

  overview(q: PeriodQuery) {
    const today = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
    const dates = { from: q.from ?? q.to ?? today, to: q.to ?? today };
    const period = bounds(dates);
    return this.db.$transaction(async (tx) => {
      const { queue, oldest } = await this.queueSummary(tx);
      const actions = await tx.vacancyModerationAudit.groupBy({
        by: ['action'],
        where: {
          createdAt: period,
          action: {
            in: ['APPROVE', 'REJECT', 'RETURN_FOR_REVISION', 'UNPUBLISH'],
          },
        },
        _count: true,
      });
      const [timing] = await tx.$queryRaw<
        { averageSeconds: number | null }[]
      >`SELECT avg(extract(epoch from ("finishedAt"-"startedAt")))::float8 AS "averageSeconds"
 FROM moderation_rounds WHERE "finishedAt" >= (${period.gte}::timestamptz AT TIME ZONE 'UTC') AND "finishedAt" < (${period.lt}::timestamptz AT TIME ZONE 'UTC') AND "startedAt" <= "finishedAt" AND NOT legacy`;
      const daily = await tx.$queryRaw<
        { day: string; count: number }[]
      >`WITH days AS (SELECT ${today}::date - n AS d FROM generate_series(0,6) n)
 SELECT to_char(d,'YYYY-MM-DD') AS day,count(a.id)::int AS count FROM days LEFT JOIN vacancy_moderation_audits a
 ON a."createdAt">= d - interval '5 hours' AND a."createdAt"< d + interval '19 hours' AND a.action IN ('APPROVE','REJECT','RETURN_FOR_REVISION','UNPUBLISH')
 GROUP BY d ORDER BY d`;
      const recent = await tx.vacancyModerationAudit.findMany({
        where: { createdAt: period, actorRole: { in: ['ADMIN', 'MODERATOR'] } },
        select: audit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 5,
      });
      return {
        period: dates,
        timeZone: 'Asia/Yekaterinburg',
        first: queue.first,
        repeat: queue.repeat,
        averageSeconds: timing.averageSeconds,
        decisions: {
          APPROVE: 0,
          REJECT: 0,
          RETURN_FOR_REVISION: 0,
          UNPUBLISH: 0,
          ...Object.fromEntries(actions.map((a) => [a.action, a._count])),
        },
        daily,
        oldest: queue.oldest.map((id) => {
          const { moderationRounds, moderationAudits, ...v } = oldest.find(
            (row) => row.id === id,
          )!;
          return {
            ...v,
            round: moderationRounds[0] ?? null,
            lastDecision: moderationAudits[0] ?? null,
            group: reviewState(v.status, moderationRounds[0]),
          };
        }),
        recent,
      };
    }, consistency);
  }
}

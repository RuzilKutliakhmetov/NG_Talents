import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsTimeZone } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ApplicationService } from './application.service.js';

class Period {
  @IsIn(['7', '30', '90']) days = '7';
  @IsTimeZone() timeZone = 'UTC';
}

type Day = {
  date: string;
  count: number;
  interviews: number;
  seconds: number;
  responses: number;
};

export function summarize(rows: Day[]) {
  const total = rows.reduce(
    (a, r) => ({
      count: a.count + r.count,
      interviews: a.interviews + r.interviews,
      seconds: a.seconds + r.seconds,
      responses: a.responses + r.responses,
    }),
    { count: 0, interviews: 0, seconds: 0, responses: 0 },
  );
  return {
    count: total.count,
    interviews: total.interviews,
    hours: total.responses ? total.seconds / 3600 / total.responses : null,
  };
}

@ApiTags('Employer dashboard')
@ApiBearerAuth()
@Roles(UserRole.EMPLOYER)
@Controller('employer/:employerId/dashboard')
export class DashboardController {
  constructor(
    private readonly service: ApplicationService,
    private readonly db: PrismaService,
  ) {}
  @Get()
  @ApiOperation({
    summary: 'Hiring overview for the last 7, 30 or 90 calendar days',
  })
  async overview(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('employerId', ParseUUIDPipe) employerId: string,
    @Query() period: Period,
  ) {
    await this.service.assertEmployerAccess(user.sub, user.role, employerId);
    const days = Number(period.days);
    const zone = period.timeZone;
    const now = new Date();
    const [company, active, drafts, vacancies, next, interviewCount, rows] =
      await Promise.all([
        this.db.employer.findUniqueOrThrow({
          where: { id: employerId },
          select: { shortName: true, legalName: true },
        }),
        this.db.vacancy.count({
          where: {
            employerId,
            status: 'PUBLISHED',
            closedAt: null,
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          },
        }),
        this.db.vacancy.count({ where: { employerId, status: 'DRAFT' } }),
        this.db.vacancy.findMany({
          where: { employerId },
          orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
          take: 6,
          select: {
            id: true,
            title: true,
            status: true,
            updatedAt: true,
            _count: { select: { applications: true } },
          },
        }),
        this.db.application.findMany({
          where: {
            vacancy: { employerId },
            status: 'INTERVIEW',
            candidate: {
              candidateProfile: { isPublic: true, hideFromEmployers: false },
            },
          },
          orderBy: { updatedAt: 'desc' },
          take: 4,
          select: {
            id: true,
            candidate: { select: { firstName: true, lastName: true } },
            vacancy: { select: { title: true } },
          },
        }),
        this.db.application.count({
          where: { vacancy: { employerId }, status: 'INTERVIEW' },
        }),
        this.db.$queryRaw<Day[]>`
        WITH settings AS (
          SELECT ${zone}::text AS zone, (now() AT TIME ZONE ${zone})::date AS today, ${days}::int AS n
        ), calendar AS (
          SELECT today - i AS day FROM settings, generate_series(0, 2*n-1) i
        ), received AS (
          SELECT a.id, a."appliedAt", ((a."appliedAt" AT TIME ZONE 'UTC') AT TIME ZONE s.zone)::date AS day
          FROM applications a JOIN vacancies v ON v.id=a."vacancyId" CROSS JOIN settings s
          WHERE v."employerId"=${employerId}
            AND a."appliedAt" >= (((s.today - (2*s.n-1))::timestamp AT TIME ZONE s.zone) AT TIME ZONE 'UTC')
        ), first_action AS (
          SELECT h."applicationId" AS id, min(h."createdAt") AS stamp
          FROM application_status_history h JOIN received r ON r.id=h."applicationId"
          WHERE h."actorRole"='EMPLOYER' GROUP BY h."applicationId"
        ), totals AS (
          SELECT day, count(*)::int AS count, count(stamp)::int AS responses,
            sum(extract(epoch from (stamp-"appliedAt")))::float8 AS seconds
          FROM received LEFT JOIN first_action USING(id) GROUP BY day
        ), interviews AS (
          SELECT ((h."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE s.zone)::date AS day, count(*)::int AS interviews
          FROM application_status_history h JOIN applications a ON a.id=h."applicationId"
          JOIN vacancies v ON v.id=a."vacancyId" CROSS JOIN settings s
          WHERE v."employerId"=${employerId} AND h."toStatus"='INTERVIEW'
            AND h."createdAt" >= (((s.today - (2*s.n-1))::timestamp AT TIME ZONE s.zone) AT TIME ZONE 'UTC')
          GROUP BY 1
        )
        SELECT to_char(day,'YYYY-MM-DD') AS date, coalesce(t.count,0) AS count,
          coalesce(t.responses,0) AS responses, coalesce(t.seconds,0) AS seconds, coalesce(i.interviews,0) AS interviews
        FROM calendar LEFT JOIN totals t USING(day) LEFT JOIN interviews i USING(day) ORDER BY day
      `,
      ]);
    const fresh = await this.db.application.groupBy({
      by: ['vacancyId'],
      where: { vacancyId: { in: vacancies.map((v) => v.id) }, status: 'NEW' },
      _count: { _all: true },
    });
    const recent = rows.slice(days);
    return {
      company: company.shortName || company.legalName,
      active,
      drafts,
      interviewCount,
      next,
      previous: summarize(rows.slice(0, days)),
      current: summarize(recent),
      daily: recent.map(({ date, count }) => ({ date, count })),
      vacancies: vacancies.map(({ _count, ...v }) => ({
        ...v,
        total: _count.applications,
        fresh: fresh.find((f) => f.vacancyId === v.id)?._count._all ?? 0,
      })),
    };
  }
}

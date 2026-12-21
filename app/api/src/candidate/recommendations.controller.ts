import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  ParseUUIDPipe,
  NotFoundException,
} from '@nestjs/common';
import { IsUUID, IsOptional, IsIn } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { match, resumeData, vacancyData } from './matching.js';

class Options {
  @IsOptional() @IsUUID() resumeId?: string;
  @IsOptional() @IsIn(['true', 'false']) hidden?: string;
}
type Actor = { sub: string };
const available = (): Prisma.VacancyWhereInput => ({
  status: 'PUBLISHED',
  closedAt: null,
  OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
});

@Controller('candidate/recommendations')
@Roles(UserRole.CANDIDATE)
export class RecommendationsController {
  constructor(private readonly db: PrismaService) {}
  @Get()
  async list(@CurrentUser() user: Actor, @Query() options: Options) {
    return this.rank(user.sub, options);
  }
  @Get(':id/match')
  async detail(
    @CurrentUser() user: Actor,
    @Query() options: Options,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.rank(user.sub, options, id);
    if (!result.items.length) throw new NotFoundException();
    return result.items[0];
  }
  private async rank(userId: string, options: Options, id?: string) {
    const resumes = await this.db.resume.findMany({
      where: {
        userId,
        storageKey: null,
        status: { not: 'ARCHIVED' },
        candidateProfile: { userId },
      },
      select: { id: true, title: true, isPrimary: true },
      orderBy: [{ isPrimary: 'desc' }, { updatedAt: 'desc' }],
    });
    const resumeId = options.resumeId ?? resumes[0]?.id;
    if (!resumeId) return { resumes, items: [], resumeId: null };
    const resume = await this.db.resume.findFirst({
      where: {
        id: resumeId,
        userId,
        storageKey: null,
        status: { not: 'ARCHIVED' },
        candidateProfile: { userId },
      },
      include: resumeData,
    });
    if (!resume) throw new NotFoundException();
    const hidden = options.hidden === 'true';
    const where: Prisma.VacancyWhereInput = {
      ...available(),
      ...(id
        ? { id }
        : {
            hiddenBy: hidden ? { some: { userId } } : { none: { userId } },
            applications: {
              none: {
                candidateId: userId,
                status: { notIn: ['REJECTED', 'WITHDRAWN'] },
              },
            },
          }),
    };
    const jobs = await this.db.vacancy.findMany({
      where,
      include: vacancyData,
      orderBy: { publishedAt: 'desc' },
    });
    const items = jobs
      .map((job) => ({
        id: job.id,
        title: job.title,
        employer: job.employer.shortName || job.employer.legalName,
        city: job.locationCity,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        currency: job.currency,
        ...match(resume, job),
      }))
      .filter((x) => id || hidden || x.score > 0)
      .sort((a, b) => a.missing.length - b.missing.length || b.score - a.score);
    return { resumes, resumeId, items: hidden ? items : items.slice(0, 50) };
  }
  @Post(':id/hide')
  async hide(
    @CurrentUser() { sub: userId }: Actor,
    @Param('id', ParseUUIDPipe) vacancyId: string,
  ) {
    if (
      !(await this.db.vacancy.findFirst({
        where: { ...available(), id: vacancyId },
        select: { id: true },
      }))
    )
      throw new NotFoundException();
    return this.db.hiddenVacancy.createMany({
      data: [{ userId, vacancyId }],
      skipDuplicates: true,
    });
  }
  @Delete(':id/hide')
  show(
    @CurrentUser() { sub: userId }: Actor,
    @Param('id', ParseUUIDPipe) vacancyId: string,
  ) {
    return this.db.hiddenVacancy.deleteMany({ where: { userId, vacancyId } });
  }
}

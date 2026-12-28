import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('candidate/calendar')
@Roles(UserRole.CANDIDATE)
export class CalendarController {
  constructor(private readonly db: PrismaService) {}

  @Get('interviews')
  async interviews(@CurrentUser() user: { sub: string }) {
    const items = await this.db.application.findMany({
      where: { candidateId: user.sub, status: 'INTERVIEW' },
      include: {
        vacancy: { select: { id: true, title: true, status:true, employer: { select: { shortName: true, legalName: true } } } },
        statusHistory: { where: { toStatus: 'INTERVIEW' }, orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true, comment: true } },
      },
      orderBy: { updatedAt: 'asc' },
    });
    return items.map((item) => ({
      applicationId: item.id,
      vacancyId: item.vacancy.id,
      vacancyTitle: item.vacancy.title,
      vacancyAvailable: item.vacancy.status==='PUBLISHED',
      employer: item.vacancy.employer.shortName || item.vacancy.employer.legalName,
      scheduledAt: item.statusHistory[0]?.createdAt ?? item.updatedAt,
      comment: item.statusHistory[0]?.comment ?? null,
    }));
  }
}

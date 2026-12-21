import { Controller, Get, NotFoundException, Param, ParseUUIDPipe } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Public()
@Controller('public/employers')
export class PublicEmployerController {
  constructor(private readonly db: PrismaService) {}

  @Get(':id')
  async get(@Param('id', ParseUUIDPipe) id: string) {
    const employer = await this.db.employer.findFirst({ where: { id, verificationStatus: 'VERIFIED' }, select: { id: true, legalName: true, shortName: true, description: true, website: true, address: true, logoStorageKey: true } });
    if (!employer) throw new NotFoundException('Employer not found');
    const vacancies = await this.db.vacancy.findMany({ where: { employerId: id, status: 'PUBLISHED' }, select: { id: true, title: true, city: true, employmentType: true, workFormat: true, salaryMin: true, salaryMax: true, salaryCurrency: true, publishedAt: true }, orderBy: { publishedAt: 'desc' } });
    return { ...employer, vacanciesCount: vacancies.length, vacancies };
  }
}

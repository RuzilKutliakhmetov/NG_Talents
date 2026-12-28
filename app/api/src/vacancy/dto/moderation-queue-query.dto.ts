import {
  ApiPropertyOptional as Optional,
  IntersectionType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  IsDateString,
  Matches,
  Max,
  Min,
  MaxLength,
} from 'class-validator';
import {
  EmploymentType,
  VacancyRegion,
  VacancyStatus,
  VacancyModerationAction,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { BadRequestException } from '@nestjs/common';

export const groups = [
  'FIRST',
  'REPEAT',
  'REVISION',
  'PUBLISHED',
  'REJECTED',
  'UNPUBLISHED',
  'PAUSED',
  'CLOSED',
  'ARCHIVED',
] as const;

export class PageQuery {
  @Optional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000000)
  page = 1;
  @Optional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}
export class PeriodQuery {
  @Optional({ format: 'date' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  from?: string;
  @Optional({ format: 'date' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  to?: string;
}
export function bounds(q: PeriodQuery) {
  if (q.from && q.to && q.from > q.to)
    throw new BadRequestException('Начальная дата позже конечной');
  // Business dates are inclusive in Yekaterinburg (UTC+05). Database timestamps use UTC.
  const midnight = (day: string) => new Date(day + 'T00:00:00+05:00');
  return {
    gte: q.from ? midnight(q.from) : undefined,
    lt: q.to ? new Date(+midnight(q.to) + 86400000) : undefined,
  };
}
class DatedPage extends IntersectionType(PageQuery, PeriodQuery) {}
export class ModerationQueueQueryDto extends DatedPage {
  @Optional({ enum: ['queue', 'all'] })
  @IsOptional()
  @IsIn(['queue', 'all'])
  scope?: 'queue' | 'all';
  @Optional({ enum: VacancyStatus })
  @IsOptional()
  @IsEnum(VacancyStatus)
  status?: VacancyStatus;
  @Optional({ enum: [...groups] })
  @IsOptional()
  @IsIn(groups)
  group?: (typeof groups)[number];
  @Optional() @IsOptional() @IsString() @MaxLength(200) search?: string;
  @Optional({ enum: VacancyRegion })
  @IsOptional()
  @IsEnum(VacancyRegion)
  locationRegion?: VacancyRegion;
  @Optional({ enum: EmploymentType })
  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;
  @Optional() @IsOptional() @IsUUID() employerId?: string;
  @Optional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  direction?: 'asc' | 'desc';
}
export class HistoryQuery extends DatedPage {
 @Optional() @IsOptional() @IsIn(["true","false"]) reviewsOnly?:string;
 @Optional() @IsOptional() @IsIn(["true","false"]) decisionsOnly?:string;
  @Optional() @IsOptional() @IsUUID() actorId?: string;
  @Optional() @IsOptional() @IsUUID() employerId?: string;
  @Optional() @IsOptional() @IsUUID() vacancyId?: string;
  @Optional({ enum: VacancyModerationAction })
  @IsOptional()
  @IsEnum(VacancyModerationAction)
  action?: VacancyModerationAction;
}
export class CompanyQuery extends PageQuery {
  @Optional() @IsOptional() @IsString() @MaxLength(200) search?: string;
  @Optional({ enum: VerificationStatus })
  @IsOptional()
  @IsEnum(VerificationStatus)
  verificationStatus?: VerificationStatus;
}
export class VersionsQuery extends PageQuery {
 @Optional() @IsOptional() @IsUUID() roundId?:string;
  @Optional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  base?: number;
  @Optional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  target?: number;
}

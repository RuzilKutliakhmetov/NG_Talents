import {
  RoundDto,
  ReviewCommand,
  ReasonDto,
  ReassignDto,
  PublishedDecision,
  ChecklistDto,
  NoteDto,
  QuoteDto,
  ResolveDto,
  checklist,
  reasons,
} from './dto/review-command.dto.js';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiConflictResponse,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../generated/prisma/client.js';
import {
  ModerationAuditPageResponseDto,
  ModerationAuditQueryDto,
  ModerationQueueQueryDto,
} from './dto/index.js';
import { VacancyService } from './vacancy.service.js';
import { ModerationReadService } from './moderation-read.service.js';

@ApiTags('Vacancy moderation')
@ApiBearerAuth()
@ApiBadRequestResponse({
  description: 'Некорректный запрос или переход статуса',
})
@ApiUnauthorizedResponse({ description: 'Требуется авторизация' })
@ApiForbiddenResponse({ description: 'Нет прав на модерацию' })
@ApiNotFoundResponse({ description: 'Вакансия не найдена' })
@ApiConflictResponse({
  description: 'Вакансия изменилась или отсутствует активный раунд',
})
@Controller('moderation/vacancies')
@Roles(UserRole.ADMIN, UserRole.MODERATOR)
export class ModerationController {
  constructor(
    private readonly service: VacancyService,
    private readonly reads: ModerationReadService,
  ) {}

  @Get('capabilities')
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        workspace: { type: 'boolean' },
        decisions: { type: 'boolean' },
      },
    },
  })
  capabilities() {
    return {
      workspace: process.env.MODERATION_WORKSPACE_ENABLED === 'true',
      decisions: process.env.MODERATION_DECISIONS_ENABLED === 'true',
    };
  }

  @Get()
  list(
    @Query() query: ModerationQueueQueryDto,
    @CurrentUser() user: { sub: string },
  ) {
    if (
      query.scope ||
      query.group ||
      query.from ||
      query.to ||
      query.direction ||
      query.employerId ||
      query.locationRegion ||
      query.employmentType ||
      (query.status &&
        !['MODERATION', 'PENDING_MODERATION'].includes(query.status))
    ) {
      return this.reads.list(query, user.sub);
    }
    return this.service.listModerationQueue(query);
  }

  @Get('rules') rules() {
    return { checklist, reasons, leaseMinutes: 30 };
  }
  @Post(':vacancyId/start')
  start(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: ReviewCommand,
  ) {
    return this.service.review(
      user.sub,
      user.role,
      id,
      'START_MODERATION',
      dto,
    );
  }
  @Post(':vacancyId/approve')
  approve(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: ReviewCommand,
  ) {
    return this.service.review(user.sub, user.role, id, 'APPROVE', dto);
  }
  @Post(':vacancyId/reject')
  reject(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.service.review(user.sub, user.role, id, 'REJECT', dto);
  }
  @Post(':vacancyId/return-for-revision')
  returnForRevision(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.service.review(
      user.sub,
      user.role,
      id,
      'RETURN_FOR_REVISION',
      dto,
    );
  }
  @Post(':vacancyId/request-correction')
  requestCorrection(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: PublishedDecision,
  ) {
    return this.service.review(
      user.sub,
      user.role,
      id,
      'RETURN_FOR_REVISION',
      dto,
    );
  }
  @Post(':vacancyId/unpublish')
  unpublish(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: PublishedDecision,
  ) {
    return this.service.review(user.sub, user.role, id, 'UNPUBLISH', dto);
  }
  @Post(':vacancyId/release')
  release(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: ReviewCommand,
  ) {
    return this.service.review(user.sub, user.role, id, 'RELEASE', dto);
  }
  @Post(':vacancyId/reassign')
  @Roles(UserRole.ADMIN)
  reassign(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: ReassignDto,
  ) {
    return this.service.review(user.sub, user.role, id, 'REASSIGN', dto);
  }
  @Post(':vacancyId/renew')
  renew(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: RoundDto,
  ) {
    return this.service.editReview(user.sub, id, { op: 'renew', data: dto });
  }
  @Patch(':vacancyId/checklist')
  checklist(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: ChecklistDto,
  ) {
    return this.service.editReview(user.sub, id, {
      op: 'checklist',
      data: dto,
    });
  }
  @Patch(':vacancyId/note')
  note(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: NoteDto,
  ) {
    return this.service.editReview(user.sub, id, { op: 'note', data: dto });
  }
  @Post(':vacancyId/quote')
  quote(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Body() dto: QuoteDto,
  ) {
    return this.service.editReview(user.sub, id, { op: 'quote', data: dto });
  }
  @Patch(':vacancyId/issues/:issueId')
  resolve(
    @CurrentUser() user: { sub: string; role: UserRole },
    @Param('vacancyId', ParseUUIDPipe) id: string,
    @Param('issueId', ParseUUIDPipe) issueId: string,
    @Body() dto: ResolveDto,
  ) {
    return this.service.editReview(user.sub, id, {
      op: 'resolve',
      data: dto,
      issueId,
    });
  }

  @Get(':vacancyId/audit')
  @ApiOkResponse({ type: ModerationAuditPageResponseDto })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number, maximum: 50 })
  audit(
    @Param('vacancyId', ParseUUIDPipe) vacancyId: string,
    @Query() query: ModerationAuditQueryDto,
  ) {
    return this.service.listModerationAudit(vacancyId, query.page, query.limit);
  }
}

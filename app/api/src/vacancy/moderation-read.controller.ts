import { Controller, Get, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../generated/prisma/client.js';
import {
  CompanyQuery,
  HistoryQuery,
  ModerationQueueQueryDto,
  PeriodQuery,
  VersionsQuery,
} from './dto/moderation-queue-query.dto.js';
import { ModerationReadService } from './moderation-read.service.js';

@ApiTags('Vacancy moderation')
@ApiBearerAuth()
@ApiBadRequestResponse({ description: 'Ошибка фильтров или интервала' })
@ApiNotFoundResponse({ description: 'Запись не найдена' })
@ApiForbiddenResponse({ description: 'Недостаточно прав' })
@ApiUnauthorizedResponse({ description: 'Необходима авторизация' })
@Controller('moderation')
@Roles(UserRole.ADMIN, UserRole.MODERATOR)
export class ModerationReadController {
  constructor(private readonly reads: ModerationReadService) {}
  @Get('vacancies/:id/neighbors')
  @ApiOperation({ summary: 'Позиция в отфильтрованном списке' })
  neighbors(
    @CurrentUser() user: { sub: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: ModerationQueueQueryDto,
  ) {
    return this.reads.neighbors(id, q, user.sub);
  }
  @Get('vacancies/:id/versions')
  @ApiOperation({ summary: 'История снимков и сравнение раундов' })
  versions(@Param('id', ParseUUIDPipe) id: string, @Query() q: VersionsQuery) {
    return this.reads.versions(id, q);
  }
  @Get('vacancies/:id')
  @ApiOperation({ summary: 'Карточка вакансии для модератора' })
  detail(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.reads.detail(id, user.sub);
  }
  @Get('employers')
  @ApiOperation({ summary: 'Реестр работодателей' })
  companies(@Query() q: CompanyQuery) {
    return this.reads.companies(q);
  }
  @Get('employers/:id')
  @ApiOperation({ summary: 'Профиль и статистика работодателя' })
  employer(@Param('id', ParseUUIDPipe) id: string) {
    return this.reads.employer(id);
  }
  @Get('audit')
  @ApiOperation({ summary: 'Журнал модерации' })
  history(@Query() q: HistoryQuery) {
    return this.reads.history(q);
  }
  @Get('dashboard')
  @ApiOperation({
    summary: 'Очередь, результаты дня и динамика решений за период',
  })
  dashboard(@Query() q: PeriodQuery) {
    return this.reads.dashboard(q);
  }
  @Get('overview')
  @ApiOperation({ summary: 'Показатели модерации' })
  overview(@Query() q: PeriodQuery) {
    return this.reads.overview(q);
  }
}

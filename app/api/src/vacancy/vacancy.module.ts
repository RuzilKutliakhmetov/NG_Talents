import { Module } from '@nestjs/common';
import { ModerationReadController } from './moderation-read.controller.js';
import { ModerationReadService } from './moderation-read.service.js';
import { ModerationController } from './moderation.controller.js';
import {
  EmployerVacancyController,
  VacancyController,
} from './vacancy.controller.js';
import { VacancyService } from './vacancy.service.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
  imports: [NotificationsModule],
  controllers: [
    VacancyController,
    EmployerVacancyController,
    ModerationController,
    ModerationReadController,
  ],
  providers: [VacancyService, ModerationReadService],
})
export class VacancyModule {}

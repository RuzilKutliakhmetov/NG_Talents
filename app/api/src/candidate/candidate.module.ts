import { Module } from '@nestjs/common';
import { CandidateController } from './candidate.controller.js';
import { CandidateService } from './candidate.service.js';

import { RecommendationsController } from './recommendations.controller.js';
import { StatisticsController } from './statistics.controller.js';
import { CalendarController } from './calendar.controller.js';

@Module({
  controllers: [CandidateController, RecommendationsController, StatisticsController, CalendarController],
  providers: [CandidateService],
})
export class CandidateModule {}

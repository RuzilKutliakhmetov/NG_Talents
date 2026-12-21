import { Module } from '@nestjs/common';
import { EmployerController } from './employer.controller.js';
import { EmployerService } from './employer.service.js';
import { PublicEmployerController } from './public-employer.controller.js';

@Module({ controllers: [EmployerController, PublicEmployerController], providers: [EmployerService] })
export class EmployerModule {}

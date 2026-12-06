import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  controllers: [ReportsController],
  providers: [DashboardService, ReportsService],
})
export class ReportsModule {}

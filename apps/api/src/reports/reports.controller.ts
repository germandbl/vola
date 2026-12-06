import { Controller, Get, Query } from '@nestjs/common';
import {
  reportQuerySchema,
  type AuthUser,
  type BranchReport,
  type Dashboard,
  type DriverReport,
  type OrderReport,
  type ReportQuery,
} from '@vola/shared';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { DashboardService } from './dashboard.service.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
export class ReportsController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('dashboard')
  findDashboard(@CurrentUser() user: AuthUser): Promise<Dashboard> {
    return this.dashboardService.findDashboard(user);
  }

  @Get('orders')
  findOrderReport(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(reportQuerySchema)) query: ReportQuery,
  ): Promise<OrderReport> {
    return this.reportsService.findOrderReport(user, query);
  }

  @Get('branches')
  findBranchReport(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(reportQuerySchema)) query: ReportQuery,
  ): Promise<BranchReport> {
    return this.reportsService.findBranchReport(user, query);
  }

  @Get('drivers')
  findDriverReport(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(reportQuerySchema)) query: ReportQuery,
  ): Promise<DriverReport> {
    return this.reportsService.findDriverReport(user, query);
  }
}

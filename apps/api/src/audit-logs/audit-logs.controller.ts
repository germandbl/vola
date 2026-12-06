import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import {
  auditLogListQuerySchema,
  type AuditLogDetail,
  type AuditLogListQuery,
  type AuditLogSummary,
  type AuthUser,
  type Paginated,
} from '@vola/shared';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AuditLogsService } from './audit-logs.service.js';

@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  findPage(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(auditLogListQuerySchema))
    query: AuditLogListQuery,
  ): Promise<Paginated<AuditLogSummary>> {
    return this.auditLogsService.findPage(user, query);
  }

  @Get(':auditLogId')
  findDetail(
    @CurrentUser() user: AuthUser,
    @Param('auditLogId', ParseIntPipe) auditLogId: number,
  ): Promise<AuditLogDetail> {
    return this.auditLogsService.findDetail(user, auditLogId);
  }
}

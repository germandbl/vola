import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import {
  PAGE_SIZE,
  auditActionSchema,
  canViewAllAuditLogs,
  canViewAuditLogs,
  type AuditAction,
  type AuditLogListQuery,
  type AuditLogSummary,
  type AuthUser,
  type Paginated,
} from '@vola/shared';
import { and, count, desc, eq, or, type SQL } from 'drizzle-orm';
import { getPageOffset, toPaginated } from '../common/pagination.js';
import { containsText } from '../common/text-search.js';
import { DATABASE, type Database } from '../database/database.module.js';
import { organizations } from '../organizations/organizations.schema.js';
import { users } from '../users/users.schema.js';
import { auditLogs } from './audit-logs.schema.js';

export interface AuditEntry {
  action: AuditAction;
  statusCode: number;
  userId: number | null;
  organizationId: number | null;
  details: Record<string, string>;
}

function matchesUserSearch(search: string): SQL | undefined {
  return or(containsText(users.name, search), containsText(users.email, search));
}

@Injectable()
export class AuditLogsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async record(entry: AuditEntry): Promise<void> {
    await this.database.insert(auditLogs).values(entry);
  }

  async findPage(
    user: AuthUser,
    query: AuditLogListQuery,
  ): Promise<Paginated<AuditLogSummary>> {
    if (!canViewAuditLogs(user)) {
      throw new ForbiddenException(
        `User ${user.id} cannot view the audit log`,
      );
    }
    const filters = and(
      canViewAllAuditLogs(user)
        ? undefined
        : eq(auditLogs.organizationId, user.organizationId),
      query.action ? eq(auditLogs.action, query.action) : undefined,
      query.search ? matchesUserSearch(query.search) : undefined,
    );
    const rows = await this.database
      .select({
        id: auditLogs.id,
        createdAt: auditLogs.createdAt,
        action: auditLogs.action,
        statusCode: auditLogs.statusCode,
        details: auditLogs.details,
        userName: users.name,
        userEmail: users.email,
        organizationName: organizations.name,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .leftJoin(organizations, eq(auditLogs.organizationId, organizations.id))
      .where(filters)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .limit(PAGE_SIZE)
      .offset(getPageOffset(query.page));
    const [{ totalItems }] = await this.database
      .select({ totalItems: count() })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(filters);
    const items = rows.map((row) => ({
      ...row,
      action: auditActionSchema.parse(row.action),
      createdAt: row.createdAt.toISOString(),
    }));
    return toPaginated(items, query.page, totalItems);
  }
}

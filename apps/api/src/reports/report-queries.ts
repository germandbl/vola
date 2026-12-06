import { ForbiddenException } from '@nestjs/common';
import { canViewAllOrders, canViewOrders, type AuthUser } from '@vola/shared';
import { and, eq, gte, lt, sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { findRegionDayRange } from '../common/region-calendar.js';
import { orders } from '../orders/orders.schema.js';

export interface ReportPeriod {
  from: string;
  to: string;
}

// Los reportes salen de las mismas órdenes que ve la persona: Volá! todas, un cliente solo las suyas.
export function findVisibleOrders(user: AuthUser): SQL | undefined {
  if (!canViewOrders(user)) {
    throw new ForbiddenException('You cannot see reports');
  }
  if (canViewAllOrders(user)) return undefined;
  return eq(orders.organizationId, user.organizationId);
}

export function isCreatedWithin(period: ReportPeriod): SQL | undefined {
  const { start, end } = findRegionDayRange(period.from, period.to);
  return and(gte(orders.createdAt, start), lt(orders.createdAt, end));
}

export function countWhere(condition: SQL | undefined) {
  return sql<number>`count(*) filter (where ${condition})`.mapWith(Number);
}

export function sumWhere(amount: AnyColumn, condition: SQL | undefined) {
  return sql<number>`coalesce(sum(${amount}) filter (where ${condition}), 0)`.mapWith(Number);
}

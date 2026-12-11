import { Inject, Injectable } from '@nestjs/common';
import {
  ACTIVE_ORDER_STATUSES,
  AccountRequestStatus,
  DASHBOARD_DAYS,
  DASHBOARD_TOP_BRANCHES,
  OrderStatus,
  canReviewAccountRequests,
  type AuthUser,
  type CurrencyAmount,
  type Dashboard,
  type DailyDeliveries,
  type OrderFunnel,
  type TopBranch,
} from '@vola/shared';
import {
  and,
  countDistinct,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { accountRequests } from '../account-requests/account-requests.schema.js';
import { branches } from '../branches/branches.schema.js';
import {
  addDays,
  findRegionDate,
  findRegionDayRange,
  findStartOfRegionMonth,
} from '../common/region-calendar.js';
import { countries } from '../countries/countries.schema.js';
import { DATABASE, type Database } from '../database/database.module.js';
import { regionDeliveryDate } from '../invoices/invoice-queries.js';
import { merchants } from '../merchants/merchants.schema.js';
import { orderStatusChanges, orders } from '../orders/orders.schema.js';
import { organizations } from '../organizations/organizations.schema.js';
import { countWhere, findVisibleOrders, sumWhere } from './report-queries.js';

const isDelivered = eq(orders.status, OrderStatus.Delivered);
const isCancelled = eq(orders.status, OrderStatus.Cancelled);
const isActive = inArray(orders.status, ACTIVE_ORDER_STATUSES);

// Volá! puede completar una orden sin que el motorista marque "en camino": entregada también cuenta como recogida.
const wasPickedUp = or(
  isDelivered,
  sql`exists (select 1 from ${orderStatusChanges} where ${orderStatusChanges.orderId} = ${orders.id} and ${orderStatusChanges.status} = ${OrderStatus.OnTheWay})`,
);
// Liberar una orden le quita la fecha de asignación; si ya la habían recogido, igual tuvo motorista.
const wasAssigned = or(isNotNull(orders.assignedAt), wasPickedUp);

function isWithin(column: typeof orders.createdAt, range: { start: Date; end: Date }): SQL | undefined {
  return and(gte(column, range.start), lt(column, range.end));
}

@Injectable()
export class DashboardService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async findDashboard(user: AuthUser): Promise<Dashboard> {
    const visibleOrders = findVisibleOrders(user);
    const now = new Date();
    const today = findRegionDate(now);
    const todayRange = findRegionDayRange(today, today);
    const thisMonth = { start: findStartOfRegionMonth(now), end: todayRange.end };

    const [counts] = await this.database
      .select({
        orderCount: countWhere(isWithin(orders.createdAt, todayRange)),
        deliveredCount: countWhere(and(isDelivered, isWithin(orders.statusChangedAt, todayRange))),
        cancelledCount: countWhere(and(isCancelled, isWithin(orders.statusChangedAt, todayRange))),
        activeCount: countWhere(isActive),
        withoutDriverCount: countWhere(and(isActive, isNull(orders.driverId))),
      })
      .from(orders)
      .where(visibleOrders);
    const [driversOnRoute] = await this.database
      .select({ count: countDistinct(orders.driverId) })
      .from(orders)
      .where(and(visibleOrders, isActive));

    return {
      today: {
        orderCount: counts.orderCount,
        deliveredCount: counts.deliveredCount,
        cancelledCount: counts.cancelledCount,
        sales: await this.findSalesDeliveredWithin(visibleOrders, todayRange),
      },
      activeCount: counts.activeCount,
      withoutDriverCount: counts.withoutDriverCount,
      driversOnRouteCount: driversOnRoute.count,
      pendingAccountRequestCount: await this.countPendingAccountRequests(user),
      dailyDeliveries: await this.findDailyDeliveries(visibleOrders, today),
      topBranchesThisMonth: await this.findTopBranches(visibleOrders, thisMonth),
      funnelThisMonth: await this.findOrderFunnel(visibleOrders, thisMonth),
    };
  }

  // Cada país cobra en su moneda: los montos no se suman entre monedas.
  private findSalesDeliveredWithin(
    visibleOrders: SQL | undefined,
    range: { start: Date; end: Date },
  ): Promise<CurrencyAmount[]> {
    return this.database
      .select({
        currency: countries.currency,
        amount: sumWhere(orders.total, isDelivered),
      })
      .from(orders)
      .innerJoin(organizations, eq(orders.organizationId, organizations.id))
      .leftJoin(countries, eq(organizations.countryId, countries.id))
      .where(and(visibleOrders, isDelivered, isWithin(orders.statusChangedAt, range)))
      .groupBy(countries.currency)
      .orderBy(countries.currency);
  }

  // Los días sin entregas también van, en cero, para que el gráfico no salte días.
  private async findDailyDeliveries(
    visibleOrders: SQL | undefined,
    today: string,
  ): Promise<DailyDeliveries[]> {
    const firstDay = addDays(today, 1 - DASHBOARD_DAYS);
    const rows = await this.database
      .select({
        date: regionDeliveryDate,
        deliveredCount: sql<number>`count(*)`.mapWith(Number),
      })
      .from(orders)
      .where(
        and(
          visibleOrders,
          isDelivered,
          isWithin(orders.statusChangedAt, findRegionDayRange(firstDay, today)),
        ),
      )
      .groupBy(regionDeliveryDate);
    const countByDate = new Map(rows.map((row) => [row.date, row.deliveredCount]));

    return Array.from({ length: DASHBOARD_DAYS }, (_, index) => {
      const date = addDays(firstDay, index);
      return { date, deliveredCount: countByDate.get(date) ?? 0 };
    });
  }

  private findTopBranches(
    visibleOrders: SQL | undefined,
    range: { start: Date; end: Date },
  ): Promise<TopBranch[]> {
    const deliveredCount = sql<number>`count(*)`.mapWith(Number);
    return this.database
      .select({
        branchId: branches.id,
        merchantName: merchants.name,
        branchName: branches.name,
        deliveredCount,
      })
      .from(orders)
      .innerJoin(branches, eq(orders.branchId, branches.id))
      .innerJoin(merchants, eq(branches.merchantId, merchants.id))
      .where(and(visibleOrders, isDelivered, isWithin(orders.statusChangedAt, range)))
      .groupBy(branches.id, merchants.name, branches.name)
      .orderBy(desc(deliveredCount), merchants.name)
      .limit(DASHBOARD_TOP_BRANCHES);
  }

  // Sigue a las órdenes creadas en el período, aunque se hayan entregado después.
  private async findOrderFunnel(
    visibleOrders: SQL | undefined,
    range: { start: Date; end: Date },
  ): Promise<OrderFunnel> {
    const [funnel] = await this.database
      .select({
        createdCount: sql<number>`count(*)`.mapWith(Number),
        assignedCount: countWhere(wasAssigned),
        pickedUpCount: countWhere(wasPickedUp),
        deliveredCount: countWhere(isDelivered),
      })
      .from(orders)
      .where(and(visibleOrders, isWithin(orders.createdAt, range)));
    return funnel;
  }

  private async countPendingAccountRequests(user: AuthUser): Promise<number | null> {
    if (!canReviewAccountRequests(user)) return null;
    return this.database.$count(
      accountRequests,
      eq(accountRequests.status, AccountRequestStatus.Pending),
    );
  }
}

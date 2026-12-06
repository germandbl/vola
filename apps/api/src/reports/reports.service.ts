import { Inject, Injectable } from '@nestjs/common';
import {
  ACTIVE_ORDER_STATUSES,
  OrderStatus,
  PaymentMethod,
  findReportPeriodIssue,
  type AuthUser,
  type BranchReport,
  type DriverReport,
  type OrderReport,
  type ReportQuery,
} from '@vola/shared';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { branches } from '../branches/branches.schema.js';
import { createFieldValidationException } from '../common/field-validation.js';
import {
  findRegionDate,
  toPeriod,
  toPeriodStartDate,
} from '../common/region-calendar.js';
import { countries } from '../countries/countries.schema.js';
import { customers } from '../customers/customers.schema.js';
import { DATABASE, type Database } from '../database/database.module.js';
import { drivers } from '../drivers/drivers.schema.js';
import { merchants } from '../merchants/merchants.schema.js';
import { orders } from '../orders/orders.schema.js';
import { organizations } from '../organizations/organizations.schema.js';
import { users } from '../users/users.schema.js';
import {
  countWhere,
  findVisibleOrders,
  isCreatedWithin,
  sumWhere,
  type ReportPeriod,
} from './report-queries.js';

const driverUsers = alias(users, 'driver_users');
const driverOwners = alias(organizations, 'driver_owners');

const isDelivered = eq(orders.status, OrderStatus.Delivered);
const isCancelled = eq(orders.status, OrderStatus.Cancelled);
const SECONDS_PER_MINUTE = 60;

function findReportPeriod(query: ReportQuery, now: Date): ReportPeriod {
  const today = findRegionDate(now);
  const from = query.from ?? toPeriodStartDate(toPeriod(today));
  const to = query.to ?? today;
  const issue = findReportPeriodIssue(from, to);
  if (issue) throw createFieldValidationException('from', issue);
  return { from, to };
}

@Injectable()
export class ReportsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async findOrderReport(user: AuthUser, query: ReportQuery): Promise<OrderReport> {
    const visibleOrders = findVisibleOrders(user);
    const period = findReportPeriod(query, new Date());
    const rows = await this.database
      .select({
        id: orders.id,
        createdAt: orders.createdAt,
        organizationName: organizations.name,
        merchantName: merchants.name,
        branchName: branches.name,
        customerName: customers.name,
        customerPhone: customers.phoneNumber,
        deliveryAddress: orders.deliveryAddress,
        status: orders.status,
        paymentMethod: orders.paymentMethod,
        currency: countries.currency,
        subtotal: orders.subtotal,
        customerDeliveryFee: orders.customerDeliveryFee,
        total: orders.total,
        volaDeliveryFee: orders.volaDeliveryFee,
        driverName: driverUsers.name,
        distanceKm: orders.distanceKm,
        statusChangedAt: orders.statusChangedAt,
        cancellationReason: orders.cancellationReason,
      })
      .from(orders)
      .innerJoin(organizations, eq(orders.organizationId, organizations.id))
      .leftJoin(countries, eq(organizations.countryId, countries.id))
      .innerJoin(branches, eq(orders.branchId, branches.id))
      .innerJoin(merchants, eq(branches.merchantId, merchants.id))
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(drivers, eq(orders.driverId, drivers.id))
      .leftJoin(driverUsers, eq(drivers.userId, driverUsers.id))
      .where(and(visibleOrders, isCreatedWithin(period)))
      .orderBy(asc(orders.createdAt), asc(orders.id));

    return {
      ...period,
      rows: rows.map(({ createdAt, statusChangedAt, ...row }) => ({
        ...row,
        createdAt: createdAt.toISOString(),
        finishedAt: ACTIVE_ORDER_STATUSES.includes(row.status)
          ? null
          : statusChangedAt.toISOString(),
      })),
    };
  }

  async findBranchReport(user: AuthUser, query: ReportQuery): Promise<BranchReport> {
    const visibleOrders = findVisibleOrders(user);
    const period = findReportPeriod(query, new Date());
    const rows = await this.database
      .select({
        branchId: branches.id,
        organizationName: organizations.name,
        merchantName: merchants.name,
        branchName: branches.name,
        currency: countries.currency,
        orderCount: sql<number>`count(*)`.mapWith(Number),
        deliveredCount: countWhere(isDelivered),
        cancelledCount: countWhere(isCancelled),
        sales: sumWhere(orders.total, isDelivered),
        cashSales: sumWhere(
          orders.total,
          and(isDelivered, eq(orders.paymentMethod, PaymentMethod.Cash)),
        ),
        cardSales: sumWhere(
          orders.total,
          and(isDelivered, eq(orders.paymentMethod, PaymentMethod.Card)),
        ),
        customerDeliveryFees: sumWhere(orders.customerDeliveryFee, isDelivered),
        volaDeliveryFees: sumWhere(orders.volaDeliveryFee, isDelivered),
      })
      .from(orders)
      .innerJoin(branches, eq(orders.branchId, branches.id))
      .innerJoin(merchants, eq(branches.merchantId, merchants.id))
      .innerJoin(organizations, eq(orders.organizationId, organizations.id))
      .leftJoin(countries, eq(organizations.countryId, countries.id))
      .where(and(visibleOrders, isCreatedWithin(period)))
      .groupBy(
        branches.id,
        organizations.name,
        merchants.name,
        branches.name,
        countries.currency,
      )
      .orderBy(asc(organizations.name), asc(merchants.name), asc(branches.name));

    return { ...period, rows };
  }

  async findDriverReport(user: AuthUser, query: ReportQuery): Promise<DriverReport> {
    const visibleOrders = findVisibleOrders(user);
    const period = findReportPeriod(query, new Date());
    const deliverySeconds = sql`extract(epoch from ${orders.statusChangedAt} - ${orders.assignedAt})`;
    const rows = await this.database
      .select({
        driverId: drivers.id,
        driverName: driverUsers.name,
        organizationName: driverOwners.name,
        currency: countries.currency,
        deliveredCount: countWhere(isDelivered),
        cancelledCount: countWhere(isCancelled),
        distanceKm: sumWhere(orders.distanceKm, isDelivered),
        cashCollected: sumWhere(
          orders.total,
          and(isDelivered, eq(orders.paymentMethod, PaymentMethod.Cash)),
        ),
        // ::integer para que llegue como número y no como texto.
        averageDeliveryMinutes: sql<
          number | null
        >`round(avg(${deliverySeconds}) filter (where ${isDelivered}) / ${SECONDS_PER_MINUTE})::integer`,
      })
      .from(orders)
      .innerJoin(drivers, eq(orders.driverId, drivers.id))
      .innerJoin(driverUsers, eq(drivers.userId, driverUsers.id))
      .innerJoin(driverOwners, eq(driverUsers.organizationId, driverOwners.id))
      .innerJoin(organizations, eq(orders.organizationId, organizations.id))
      .leftJoin(countries, eq(organizations.countryId, countries.id))
      .where(and(visibleOrders, isCreatedWithin(period)))
      .groupBy(drivers.id, driverUsers.name, driverOwners.name, countries.currency)
      .orderBy(desc(countWhere(isDelivered)), asc(driverUsers.name));

    return { ...period, rows };
  }
}

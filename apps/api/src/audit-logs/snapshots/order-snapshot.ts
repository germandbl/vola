import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PREPARATION_STATUS_LABEL,
  getPreparationStatus,
  type AuditSnapshot,
} from '@vola/shared';
import { eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { branches } from '../../branches/branches.schema.js';
import { countries } from '../../countries/countries.schema.js';
import { customers } from '../../customers/customers.schema.js';
import type { Database } from '../../database/database.module.js';
import { drivers } from '../../drivers/drivers.schema.js';
import { merchants } from '../../merchants/merchants.schema.js';
import { orders } from '../../orders/orders.schema.js';
import { organizations } from '../../organizations/organizations.schema.js';
import { users } from '../../users/users.schema.js';
import { formatMoney } from './snapshot-format.js';

const driverUsers = alias(users, 'driver_users');

export async function loadOrderSnapshot(
  database: Database,
  orderId: number,
): Promise<AuditSnapshot | null> {
  const [order] = await database
    .select({
      organization: organizations.name,
      merchant: merchants.name,
      branch: branches.name,
      customer: customers.name,
      deliveryAddress: orders.deliveryAddress,
      status: orders.status,
      preparationStartedAt: orders.preparationStartedAt,
      readyAt: orders.readyAt,
      driver: driverUsers.name,
      paymentMethod: orders.paymentMethod,
      subtotal: orders.subtotal,
      customerDeliveryFee: orders.customerDeliveryFee,
      volaDeliveryFee: orders.volaDeliveryFee,
      total: orders.total,
      cancellationReason: orders.cancellationReason,
      currency: countries.currency,
    })
    .from(orders)
    .innerJoin(organizations, eq(orders.organizationId, organizations.id))
    .leftJoin(countries, eq(organizations.countryId, countries.id))
    .innerJoin(branches, eq(orders.branchId, branches.id))
    .innerJoin(merchants, eq(branches.merchantId, merchants.id))
    .innerJoin(customers, eq(orders.customerId, customers.id))
    .leftJoin(drivers, eq(orders.driverId, drivers.id))
    .leftJoin(driverUsers, eq(drivers.userId, driverUsers.id))
    .where(eq(orders.id, orderId));
  if (!order) return null;
  const { currency } = order;
  const preparationStatus = getPreparationStatus(
    order.preparationStartedAt,
    order.readyAt,
  );
  return {
    organization: order.organization,
    merchant: order.merchant,
    branch: order.branch,
    customer: order.customer,
    deliveryAddress: order.deliveryAddress,
    status: ORDER_STATUS_LABEL[order.status],
    preparation: PREPARATION_STATUS_LABEL[preparationStatus],
    driver: order.driver ?? 'Sin motorista',
    paymentMethod: PAYMENT_METHOD_LABEL[order.paymentMethod],
    subtotal: formatMoney(order.subtotal, currency),
    customerDeliveryFee: formatMoney(order.customerDeliveryFee, currency),
    volaDeliveryFee: formatMoney(order.volaDeliveryFee, currency),
    total: formatMoney(order.total, currency),
    cancellationReason: order.cancellationReason ?? '—',
  };
}

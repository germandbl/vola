import type { OrderListQuery } from '@vola/shared';
import { and, eq, gte, inArray, lt, or, sql, type SQL } from 'drizzle-orm';
import { branches } from '../branches/branches.schema.js';
import { findRegionDayRange } from '../common/region-calendar.js';
import { containsText } from '../common/text-search.js';
import { customers } from '../customers/customers.schema.js';
import type { Database } from '../database/database.module.js';
import { merchants } from '../merchants/merchants.schema.js';
import { organizations } from '../organizations/organizations.schema.js';
import { orders } from './orders.schema.js';

const MAX_ORDER_ID = 2_147_483_647;
// Con menos dígitos casi cualquier teléfono coincide.
const MIN_PHONE_DIGITS = 3;

function findOrderNumber(search: string): number | null {
  const orderNumber = Number(search.replace(/^#/, ''));
  if (!Number.isInteger(orderNumber) || orderNumber <= 0) return null;
  if (orderNumber > MAX_ORDER_ID) return null;
  return orderNumber;
}

// El teléfono se guarda con formato ("+504 9999-8888"): se comparan solo los dígitos.
function matchesCustomerPhone(search: string): SQL | undefined {
  const digits = search.replace(/\D/g, '');
  if (digits.length < MIN_PHONE_DIGITS) return undefined;
  return containsText(
    sql`regexp_replace(${customers.phoneNumber}, '[^0-9]', '', 'g')`,
    digits,
  );
}

// Subconsultas en vez de joins: así el mismo filtro sirve para contar el total de la paginación.
function matchesSearch(database: Database, search: string): SQL | undefined {
  const orderNumber = findOrderNumber(search);
  const matchingCustomers = database
    .select({ id: customers.id })
    .from(customers)
    .where(or(containsText(customers.name, search), matchesCustomerPhone(search)));
  const matchingBranches = database
    .select({ id: branches.id })
    .from(branches)
    .innerJoin(merchants, eq(branches.merchantId, merchants.id))
    .where(
      or(containsText(merchants.name, search), containsText(branches.name, search)),
    );
  const matchingOrganizations = database
    .select({ id: organizations.id })
    .from(organizations)
    .where(containsText(organizations.name, search));
  return or(
    orderNumber === null ? undefined : eq(orders.id, orderNumber),
    inArray(orders.customerId, matchingCustomers),
    inArray(orders.branchId, matchingBranches),
    inArray(orders.organizationId, matchingOrganizations),
  );
}

function isCreatedWithin(query: OrderListQuery): SQL | undefined {
  return and(
    query.from
      ? gte(orders.createdAt, findRegionDayRange(query.from, query.from).start)
      : undefined,
    query.to
      ? lt(orders.createdAt, findRegionDayRange(query.to, query.to).end)
      : undefined,
  );
}

export function findOrderListFilters(
  database: Database,
  query: OrderListQuery,
): SQL | undefined {
  return and(
    query.search ? matchesSearch(database, query.search) : undefined,
    isCreatedWithin(query),
  );
}

import { DRIVER_DOCUMENT_LABEL } from '@vola/shared';
import { eq } from 'drizzle-orm';
import {
  accountRequestDocuments,
  accountRequests,
} from '../account-requests/account-requests.schema.js';
import { branches } from '../branches/branches.schema.js';
import type { Database } from '../database/database.module.js';
import { drivers } from '../drivers/drivers.schema.js';
import { invoices } from '../invoices/invoices.schema.js';
import { merchants } from '../merchants/merchants.schema.js';
import { orders } from '../orders/orders.schema.js';
import { organizations } from '../organizations/organizations.schema.js';
import { users } from '../users/users.schema.js';

type NameFinder = (database: Database, id: number) => Promise<string | null>;

async function findOrganizationName(database: Database, id: number) {
  const [row] = await database
    .select({ name: organizations.name })
    .from(organizations)
    .where(eq(organizations.id, id));
  return row?.name ?? null;
}

async function findUserName(database: Database, id: number) {
  const [row] = await database
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, id));
  if (!row) return null;
  return `${row.name} (${row.email})`;
}

async function findMerchantName(database: Database, id: number) {
  const [row] = await database
    .select({ name: merchants.name })
    .from(merchants)
    .where(eq(merchants.id, id));
  return row?.name ?? null;
}

async function findBranchName(database: Database, id: number) {
  const [row] = await database
    .select({ merchant: merchants.name, branch: branches.name })
    .from(branches)
    .innerJoin(merchants, eq(branches.merchantId, merchants.id))
    .where(eq(branches.id, id));
  if (!row) return null;
  return `${row.merchant} · ${row.branch}`;
}

async function findDriverName(database: Database, id: number) {
  const [row] = await database
    .select({ name: users.name })
    .from(drivers)
    .innerJoin(users, eq(drivers.userId, users.id))
    .where(eq(drivers.id, id));
  return row?.name ?? null;
}

async function findOrderName(database: Database, id: number) {
  const [row] = await database
    .select({ branch: branches.name })
    .from(orders)
    .innerJoin(branches, eq(orders.branchId, branches.id))
    .where(eq(orders.id, id));
  if (!row) return null;
  return `Orden #${id} · ${row.branch}`;
}

async function findInvoiceName(database: Database, id: number) {
  const [row] = await database
    .select({ organization: organizations.name })
    .from(invoices)
    .innerJoin(organizations, eq(invoices.organizationId, organizations.id))
    .where(eq(invoices.id, id));
  if (!row) return null;
  return `Factura #${id} · ${row.organization}`;
}

async function findAccountRequestName(database: Database, id: number) {
  const [row] = await database
    .select({ name: accountRequests.name, code: accountRequests.code })
    .from(accountRequests)
    .where(eq(accountRequests.id, id));
  if (!row) return null;
  return `${row.name} (${row.code})`;
}

async function findDocumentName(database: Database, id: number) {
  const [row] = await database
    .select({ kind: accountRequestDocuments.kind })
    .from(accountRequestDocuments)
    .where(eq(accountRequestDocuments.id, id));
  if (!row) return null;
  return DRIVER_DOCUMENT_LABEL[row.kind];
}

// Una por cada parámetro de ruta que guarda la bitácora en details.
const NAME_FINDERS: Record<string, NameFinder> = {
  organizationId: findOrganizationName,
  userId: findUserName,
  merchantId: findMerchantName,
  branchId: findBranchName,
  driverId: findDriverName,
  orderId: findOrderName,
  invoiceId: findInvoiceName,
  requestId: findAccountRequestName,
  documentId: findDocumentName,
};

async function findDetailName(
  database: Database,
  key: string,
  value: string,
): Promise<string> {
  const findName = NAME_FINDERS[key];
  if (!findName) return value;
  // Una ruta llamada con un id inválido (/orders/abc) también queda anotada; ese id no se busca.
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return value;
  const name = await findName(database, id);
  return name ?? `#${value}`;
}

export async function findNamedDetails(
  database: Database,
  details: Record<string, string>,
): Promise<Record<string, string>> {
  const namedDetails: Record<string, string> = {};
  for (const [key, value] of Object.entries(details)) {
    namedDetails[key] = await findDetailName(database, key, value);
  }
  return namedDetails;
}

import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type InvoiceOrder,
  InvoiceType,
  PAGE_SIZE,
  contractCurrencySchema,
  canInvoiceMerchants,
  canViewOwnInvoices,
  InvoicePaymentStatus,
  type AuthUser,
  type InvoiceListQuery,
  type InvoiceDetail,
  type SoftwareInvoiceBreakdown,
  type InvoiceSummary,
  type Paginated,
} from '@vola/shared';
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
  type SQL,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { containsText } from '../common/text-search.js';
import { getPageOffset, toPaginated } from '../common/pagination.js';
import { countries } from '../countries/countries.schema.js';
import { DATABASE, type Database } from '../database/database.module.js';
import { orders } from '../orders/orders.schema.js';
import { organizations } from '../organizations/organizations.schema.js';
import { users } from '../users/users.schema.js';
import { selectInvoiceOrders } from './invoice-queries.js';
import { invoices, softwareInvoiceDetails } from './invoices.schema.js';
import { assertCanInvoiceMerchants } from './pending-invoices.service.js';

const createdByUsers = alias(users, 'created_by_users');
const paidByUsers = alias(users, 'paid_by_users');

// Las de envío cuentan sus órdenes; las de software guardan cuántas hubo en el mes.
const invoicedOrderCount = sql<number>`coalesce(
  ${softwareInvoiceDetails.orderCount},
  (select count(*) from ${orders} where ${orders.invoiceId} = ${invoices.id})
)`.mapWith(Number);

function isInPaymentStatus(
  status: InvoicePaymentStatus | undefined,
): SQL | undefined {
  if (status === InvoicePaymentStatus.Paid) return isNotNull(invoices.paidAt);
  if (status === InvoicePaymentStatus.Unpaid) return isNull(invoices.paidAt);
  return undefined;
}

function toIsoDate(date: Date | null): string | null {
  if (!date) return null;
  return date.toISOString();
}

interface InvoiceRow {
  createdAt: Date;
  paidAt: Date | null;
}

function toInvoiceDates<T extends InvoiceRow>(row: T) {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    paidAt: toIsoDate(row.paidAt),
  };
}

@Injectable()
export class InvoicesService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async findPage(
    user: AuthUser,
    query: InvoiceListQuery,
  ): Promise<Paginated<InvoiceSummary>> {
    const { page } = query;
    const visibleInvoices = and(
      this.findVisibleInvoices(user),
      this.findListFilters(query),
    );
    const rows = await this.selectInvoices()
      .where(visibleInvoices)
      .orderBy(desc(invoices.createdAt), desc(invoices.id))
      .limit(PAGE_SIZE)
      .offset(getPageOffset(page));
    const totalItems = await this.database.$count(invoices, visibleInvoices);

    const items = rows.map((row) => toInvoiceDates(row));
    return toPaginated(items, page, totalItems);
  }

  async findById(user: AuthUser, invoiceId: number): Promise<InvoiceDetail> {
    const [invoice] = await this.selectInvoices()
      .where(and(eq(invoices.id, invoiceId), this.findVisibleInvoices(user)))
      .limit(1);
    // No revelamos si existe una factura de otro comercio.
    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    return {
      ...toInvoiceDates(invoice),
      software: await this.findSoftwareBreakdown(invoice.type, invoiceId),
    };
  }

  async findOrdersPage(
    user: AuthUser,
    invoiceId: number,
    page: number,
  ): Promise<Paginated<InvoiceOrder>> {
    await this.findById(user, invoiceId);
    const ofInvoice = eq(orders.invoiceId, invoiceId);
    const rows = await selectInvoiceOrders(this.database)
      .where(ofInvoice)
      .orderBy(asc(orders.statusChangedAt), asc(orders.id))
      .limit(PAGE_SIZE)
      .offset(getPageOffset(page));
    const totalItems = await this.database.$count(orders, ofInvoice);
    const items = rows.map((order) => ({
      ...order,
      deliveredAt: order.deliveredAt.toISOString(),
    }));
    return toPaginated(items, page, totalItems);
  }

  async markPaid(user: AuthUser, invoiceId: number): Promise<void> {
    assertCanInvoiceMerchants(user);
    // La condición paid_at IS NULL evita registrar dos veces el pago si dos personas confirman a la vez.
    const paidInvoices = await this.database
      .update(invoices)
      .set({ paidAt: new Date(), paidByUserId: user.id })
      .where(and(eq(invoices.id, invoiceId), isNull(invoices.paidAt)))
      .returning({ id: invoices.id });
    if (paidInvoices.length > 0) return;

    const invoiceExists = await this.database.$count(
      invoices,
      eq(invoices.id, invoiceId),
    );
    if (!invoiceExists) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }
    throw new ConflictException(`Invoice ${invoiceId} is already paid`);
  }

  private async findSoftwareBreakdown(
    type: InvoiceType,
    invoiceId: number,
  ): Promise<SoftwareInvoiceBreakdown | null> {
    if (type !== InvoiceType.Software) return null;
    const [details] = await this.database
      .select()
      .from(softwareInvoiceDetails)
      .where(eq(softwareInvoiceDetails.invoiceId, invoiceId));
    if (!details) {
      throw new NotFoundException(
        `Software invoice ${invoiceId} has no details`,
      );
    }
    return {
      contractCurrency: contractCurrencySchema.parse(details.contractCurrency),
      monthlyFee: details.monthlyFee,
      includedOrders: details.includedOrders,
      extraOrderFee: details.extraOrderFee,
      monthFraction: details.monthFraction,
      proratedMonthlyFee: details.proratedMonthlyFee,
      proratedIncludedOrders: details.proratedIncludedOrders,
      orderCount: details.orderCount,
      extraOrderCount: details.extraOrderCount,
      subtotal: details.subtotal,
      exchangeRate: details.exchangeRate,
    };
  }

  private selectInvoices() {
    return this.database
      .select({
        id: invoices.id,
        type: invoices.type,
        periodStart: invoices.periodStart,
        periodEnd: invoices.periodEnd,
        organizationName: organizations.name,
        createdByName: createdByUsers.name,
        paidByName: paidByUsers.name,
        orderCount: invoicedOrderCount,
        amount: invoices.amount,
        currency: countries.currency,
        createdAt: invoices.createdAt,
        paidAt: invoices.paidAt,
      })
      .from(invoices)
      .innerJoin(organizations, eq(invoices.organizationId, organizations.id))
      .leftJoin(countries, eq(organizations.countryId, countries.id))
      .innerJoin(
        createdByUsers,
        eq(invoices.createdByUserId, createdByUsers.id),
      )
      .leftJoin(paidByUsers, eq(invoices.paidByUserId, paidByUsers.id))
      .leftJoin(
        softwareInvoiceDetails,
        eq(softwareInvoiceDetails.invoiceId, invoices.id),
      )
      .$dynamic();
  }

  // Volá! ve todas; el administrador de un comercio, solo las suyas.
  private findListFilters(query: InvoiceListQuery): SQL | undefined {
    return and(
      isInPaymentStatus(query.paymentStatus),
      query.search ? this.isOfOrganizationNamed(query.search) : undefined,
    );
  }

  private isOfOrganizationNamed(search: string): SQL {
    const matchingOrganizations = this.database
      .select({ id: organizations.id })
      .from(organizations)
      .where(containsText(organizations.name, search));
    return inArray(invoices.organizationId, matchingOrganizations);
  }

  private findVisibleInvoices(user: AuthUser): SQL | undefined {
    if (canInvoiceMerchants(user)) return undefined;
    if (canViewOwnInvoices(user)) {
      return eq(invoices.organizationId, user.organizationId);
    }
    throw new ForbiddenException('You cannot see invoices');
  }
}

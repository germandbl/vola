import { INVOICE_TYPE_LABEL, type AuditSnapshot } from '@vola/shared';
import { eq } from 'drizzle-orm';
import { findRegionDate } from '../../common/region-calendar.js';
import { countries } from '../../countries/countries.schema.js';
import type { Database } from '../../database/database.module.js';
import { invoices } from '../../invoices/invoices.schema.js';
import { organizations } from '../../organizations/organizations.schema.js';
import { formatMoney } from './snapshot-format.js';

function describePayment(paidAt: Date | null): string {
  if (!paidAt) return 'Pendiente';
  return `Pagada el ${findRegionDate(paidAt)}`;
}

export async function loadInvoiceSnapshot(
  database: Database,
  invoiceId: number,
): Promise<AuditSnapshot | null> {
  const [invoice] = await database
    .select({
      organization: organizations.name,
      type: invoices.type,
      periodStart: invoices.periodStart,
      periodEnd: invoices.periodEnd,
      amount: invoices.amount,
      paidAt: invoices.paidAt,
      currency: countries.currency,
    })
    .from(invoices)
    .innerJoin(organizations, eq(invoices.organizationId, organizations.id))
    .leftJoin(countries, eq(organizations.countryId, countries.id))
    .where(eq(invoices.id, invoiceId));
  if (!invoice) return null;
  return {
    organization: invoice.organization,
    type: INVOICE_TYPE_LABEL[invoice.type],
    period: `${invoice.periodStart} – ${invoice.periodEnd}`,
    amount: formatMoney(invoice.amount, invoice.currency),
    payment: describePayment(invoice.paidAt),
  };
}

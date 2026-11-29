import {
  INVOICE_PAYMENT_STATUS_LABEL,
  InvoicePaymentStatus,
  canInvoiceMerchants,
  invoiceListQuerySchema,
} from "@vola/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { ListFilters } from "@/components/filters/ListFilters";
import { InvoicesTable } from "@/components/invoices/InvoicesTable";
import { getCurrentUser } from "@/lib/current-user";
import { readListQuery, toQueryString } from "@/lib/list-query";

export const metadata: Metadata = { title: "Facturas · Volá!" };

const PAYMENT_STATUS_OPTIONS = Object.values(InvoicePaymentStatus).map((status) => ({
  value: status,
  label: INVOICE_PAYMENT_STATUS_LABEL[status],
}));

type InvoicesPageProps = PageProps<"/facturas">;

async function InvoicesContent({ searchParams }: Pick<InvoicesPageProps, "searchParams">) {
  const [query, currentUser] = await Promise.all([
    readListQuery(invoiceListQuerySchema, searchParams),
    getCurrentUser(),
  ]);
  // Un comercio solo ve sus facturas: buscar por cliente solo le sirve a Volá!.
  const canSearchClients = canInvoiceMerchants(currentUser);
  const filters = { paymentStatus: query.paymentStatus, search: query.search };

  return (
    <div className="flex flex-col gap-4">
      <ListFilters
        key={toQueryString(filters)}
        basePath="/facturas"
        filters={filters}
        search={canSearchClients ? { label: "Buscar", placeholder: "Nombre del cliente" } : undefined}
        selects={[
          { name: "paymentStatus", label: "Estado", allLabel: "Todas", options: PAYMENT_STATUS_OPTIONS },
        ]}
      />
      <InvoicesTable query={query} />
    </div>
  );
}

export default function InvoicesPage({ searchParams }: InvoicesPageProps) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <InvoicesContent searchParams={searchParams} />
    </Suspense>
  );
}

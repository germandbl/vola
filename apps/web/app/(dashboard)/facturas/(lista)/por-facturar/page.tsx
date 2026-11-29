import { canInvoiceMerchants } from "@vola/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { PendingInvoicesTable } from "@/components/invoices/PendingInvoicesTable";
import {
  PendingSoftwareInvoicesTable,
  SOFTWARE_PAGE_PARAM,
} from "@/components/invoices/PendingSoftwareInvoicesTable";
import { getCurrentUser } from "@/lib/current-user";
import { readPageNumber } from "@/lib/route-params";

export const metadata: Metadata = { title: "Por facturar · Volá!" };

type PendingInvoicesPageProps = PageProps<"/facturas/por-facturar">;

async function PendingInvoicesContent({ searchParams }: Pick<PendingInvoicesPageProps, "searchParams">) {
  const currentUser = await getCurrentUser();
  if (!canInvoiceMerchants(currentUser)) notFound();
  const routeSearchParams = await searchParams;
  const page = readPageNumber(routeSearchParams.page);
  const softwarePage = readPageNumber(routeSearchParams[SOFTWARE_PAGE_PARAM]);
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold">Envíos</h2>
          <p className="text-sm text-muted-foreground">Las órdenes que entregaron los motoristas de Volá! y todavía no van en ninguna factura.</p>
        </div>
        <Suspense fallback={<TableSkeleton />}>
          <PendingInvoicesTable page={page} softwarePage={softwarePage} />
        </Suspense>
      </section>
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold">Uso del software</h2>
          <p className="text-sm text-muted-foreground">
            Los días sin facturar de cada contrato, según las órdenes entregadas con cualquier motorista.
          </p>
        </div>
        <Suspense fallback={<TableSkeleton />}>
          <PendingSoftwareInvoicesTable softwarePage={softwarePage} page={page} />
        </Suspense>
      </section>
    </div>
  );
}

export default function PendingInvoicesPage({ searchParams }: PendingInvoicesPageProps) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <PendingInvoicesContent searchParams={searchParams} />
    </Suspense>
  );
}

import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { InvoiceDetailContent } from "@/components/invoices/InvoiceDetailContent";
import { Button } from "@/components/ui/button";
import { readIdParam, readPageNumber } from "@/lib/route-params";

export const metadata: Metadata = { title: "Factura · Volá!" };

type InvoicePageProps = PageProps<"/facturas/[invoiceId]">;

async function InvoiceContent({ params, searchParams }: InvoicePageProps) {
  const invoiceId = readIdParam((await params).invoiceId);
  const page = readPageNumber((await searchParams).page);
  return <InvoiceDetailContent invoiceId={invoiceId} page={page} />;
}

export default function InvoicePage({ params, searchParams }: InvoicePageProps) {
  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" className="self-start">
        <Link href="/facturas">
          <ArrowLeft data-icon="inline-start" />
          Volver a facturas
        </Link>
      </Button>
      <Suspense fallback={<TableSkeleton />}>
        <InvoiceContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

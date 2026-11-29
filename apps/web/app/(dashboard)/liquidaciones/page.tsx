import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { PendingDriversTable } from "@/components/settlements/PendingDriversTable";
import { readPageNumber } from "@/lib/route-params";

export const metadata: Metadata = { title: "Liquidaciones · Volá!" };

type PendingDriversPageProps = PageProps<"/liquidaciones">;

async function PendingDriversContent({ searchParams }: Pick<PendingDriversPageProps, "searchParams">) {
  const page = readPageNumber((await searchParams).page);
  return <PendingDriversTable page={page} />;
}

export default function PendingDriversPage({ searchParams }: PendingDriversPageProps) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <PendingDriversContent searchParams={searchParams} />
    </Suspense>
  );
}

import { canSettlePlatformCash } from "@vola/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { PendingMerchantsTable } from "@/components/settlements/PendingMerchantsTable";
import { getCurrentUser } from "@/lib/current-user";
import { readPageNumber } from "@/lib/route-params";

export const metadata: Metadata = { title: "Liquidar a comercios · Volá!" };

type PendingMerchantsPageProps = PageProps<"/liquidaciones/comercios">;

async function PendingMerchantsContent({ searchParams }: Pick<PendingMerchantsPageProps, "searchParams">) {
  const currentUser = await getCurrentUser();
  if (!canSettlePlatformCash(currentUser)) notFound();
  const page = readPageNumber((await searchParams).page);
  return <PendingMerchantsTable page={page} />;
}

export default function PendingMerchantsPage({ searchParams }: PendingMerchantsPageProps) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <PendingMerchantsContent searchParams={searchParams} />
    </Suspense>
  );
}

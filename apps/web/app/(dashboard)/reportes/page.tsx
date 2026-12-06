import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { ReportsContent } from "@/components/reports/ReportsContent";

export const metadata: Metadata = { title: "Reportes · Volá!" };

export default function ReportsPage({ searchParams }: PageProps<"/reportes">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}

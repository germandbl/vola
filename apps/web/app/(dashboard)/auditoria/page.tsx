import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { AuditLogsContent } from "@/components/audit-logs/AuditLogsContent";

export const metadata: Metadata = { title: "Bitácora de auditoría · Volá!" };

export default function AuditLogsPage({ searchParams }: PageProps<"/auditoria">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <AuditLogsContent searchParams={searchParams} />
    </Suspense>
  );
}

import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { AuditLogDetailContent } from "@/components/audit-logs/AuditLogDetailContent";
import { Button } from "@/components/ui/button";
import { readIdParam } from "@/lib/route-params";

export const metadata: Metadata = { title: "Detalle de auditoría · Volá!" };

type AuditLogPageProps = PageProps<"/auditoria/[auditLogId]">;

async function AuditLogContent({ params }: Pick<AuditLogPageProps, "params">) {
  const auditLogId = readIdParam((await params).auditLogId);
  return <AuditLogDetailContent auditLogId={auditLogId} />;
}

export default function AuditLogPage({ params }: AuditLogPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" className="self-start">
        <Link href="/auditoria">
          <ArrowLeft data-icon="inline-start" />
          Volver a la bitácora
        </Link>
      </Button>
      <Suspense fallback={<TableSkeleton />}>
        <AuditLogContent params={params} />
      </Suspense>
    </div>
  );
}

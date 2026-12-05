import { AUDIT_ACTION_LABEL, AuditAction, auditLogListQuerySchema, canViewAuditLogs } from "@vola/shared";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { ListFilters } from "@/components/filters/ListFilters";
import { getCurrentUser } from "@/lib/current-user";
import { readListQuery } from "@/lib/list-query";
import { AuditLogsTable } from "./AuditLogsTable";

const BASE_PATH = "/auditoria";

const ACTION_OPTIONS = Object.values(AuditAction).map((action) => ({
  value: action,
  label: AUDIT_ACTION_LABEL[action],
}));

interface AuditLogsContentProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function AuditLogsContent({ searchParams }: AuditLogsContentProps) {
  const currentUser = await getCurrentUser();
  if (!canViewAuditLogs(currentUser)) notFound();
  const query = await readListQuery(auditLogListQuerySchema, searchParams);
  const filters = { search: query.search, action: query.action };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Bitácora de auditoría"
        description="Quién hizo cada acción importante, cuándo y si el servidor la permitió."
      />
      <ListFilters
        basePath={BASE_PATH}
        filters={filters}
        search={{ label: "Buscar", placeholder: "Nombre o email de quien la hizo" }}
        selects={[{ name: "action", label: "Acción", allLabel: "Todas", options: ACTION_OPTIONS }]}
      />
      <AuditLogsTable query={query} basePath={BASE_PATH} />
    </div>
  );
}

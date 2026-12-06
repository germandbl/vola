import { AUDIT_ACTION_LABEL, AUDIT_DETAIL_LABEL, type AuditLogListQuery } from "@vola/shared";
import { ScrollText } from "lucide-react";
import { ListPagination } from "@/components/ListPagination";
import { ViewDetailButton } from "@/components/ViewDetailButton";
import { NoMatches } from "@/components/filters/NoMatches";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/labels";
import { hasActiveFilters } from "@/lib/list-query";
import { getAuditLogsPage } from "@/lib/organizations-data";
import { AuditResultChip } from "./AuditResultChip";

function formatDetails(details: Record<string, string>): string {
  const parts = Object.entries(details).map(([key, value]) => `${AUDIT_DETAIL_LABEL[key] ?? key} ${value}`);
  if (parts.length === 0) return "—";
  return parts.join(" · ");
}

interface AuditLogsTableProps {
  query: AuditLogListQuery;
  basePath: string;
}

export async function AuditLogsTable({ query, basePath }: AuditLogsTableProps) {
  const logs = await getAuditLogsPage(query);
  const filters = { search: query.search, action: query.action };

  if (logs.totalItems === 0 && hasActiveFilters(filters)) {
    return <NoMatches description="Probá con otro nombre, email o acción." />;
  }
  if (logs.totalItems === 0) {
    return (
      <Empty className="border border-solid bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ScrollText />
          </EmptyMedia>
          <EmptyTitle>Todavía no hay acciones registradas</EmptyTitle>
          <EmptyDescription>Cada vez que alguien cree, cambie o apruebe algo, queda anotado acá.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Quién</TableHead>
              <TableHead>Organización</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead>Detalle</TableHead>
              <TableHead>Resultado</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.items.map((log) => (
              <TableRow key={log.id}>
                <TableCell>{formatDateTime(log.createdAt)}</TableCell>
                <TableCell>
                  <div className="font-semibold">{log.userName ?? "Sin sesión"}</div>
                  {log.userEmail && <div className="text-sm text-muted-foreground">{log.userEmail}</div>}
                </TableCell>
                <TableCell>{log.organizationName ?? "—"}</TableCell>
                <TableCell>{AUDIT_ACTION_LABEL[log.action]}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{formatDetails(log.details)}</TableCell>
                <TableCell>
                  <AuditResultChip statusCode={log.statusCode} />
                </TableCell>
                <TableCell className="text-right">
                  <ViewDetailButton href={`/auditoria/${log.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ListPagination basePath={basePath} page={logs.page} totalPages={logs.totalPages} filters={filters} />
    </div>
  );
}

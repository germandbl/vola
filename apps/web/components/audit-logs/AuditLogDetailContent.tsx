import { AUDIT_ACTION_LABEL, AUDIT_DETAIL_LABEL, canViewAuditLogs } from "@vola/shared";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/current-user";
import { formatDateTime } from "@/lib/labels";
import { getAuditLog } from "@/lib/organizations-data";
import { AuditChangesCard } from "./AuditChangesCard";
import { AuditResultChip } from "./AuditResultChip";

function describeUser(userName: string | null, userEmail: string | null): string {
  if (!userName) return "Sin sesión";
  if (!userEmail) return userName;
  return `${userName} (${userEmail})`;
}

interface AuditLogDetailContentProps {
  auditLogId: number;
}

export async function AuditLogDetailContent({ auditLogId }: AuditLogDetailContentProps) {
  const currentUser = await getCurrentUser();
  if (!canViewAuditLogs(currentUser)) notFound();
  const log = await getAuditLog(auditLogId);
  const details = [
    { label: "Fecha", value: formatDateTime(log.createdAt) },
    { label: "Quién", value: describeUser(log.userName, log.userEmail) },
    { label: "Organización de quien la hizo", value: log.organizationName ?? "—" },
    ...Object.entries(log.namedDetails).map(([key, name]) => ({
      label: AUDIT_DETAIL_LABEL[key] ?? key,
      value: name,
    })),
  ];

  return (
    <>
      <PageHeader title={AUDIT_ACTION_LABEL[log.action]} description={`Registro #${log.id} de la bitácora.`} />
      <Card>
        <CardContent className="flex flex-col gap-6">
          <div className="self-start">
            <AuditResultChip statusCode={log.statusCode} />
          </div>
          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {details.map((detail) => (
              <div key={detail.label} className="flex flex-col gap-1">
                <dt className="text-sm text-muted-foreground">{detail.label}</dt>
                <dd className="font-semibold break-words">{detail.value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <AuditChangesCard before={log.before} after={log.after} />
    </>
  );
}

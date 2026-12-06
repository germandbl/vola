import { AUDIT_FIELD_LABEL, type AuditSnapshot } from "@vola/shared";
import { ArrowLeftRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const MISSING_VALUE = "—";

interface FieldChange {
  field: string;
  before: string;
  after: string;
  hasChanged: boolean;
}

// Los campos van en el orden en que los arma el API; uno que solo está antes o después también se muestra.
function listFieldChanges(before: AuditSnapshot | null, after: AuditSnapshot | null): FieldChange[] {
  const fields = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...fields].map((field) => {
    const beforeValue = before?.[field] ?? MISSING_VALUE;
    const afterValue = after?.[field] ?? MISSING_VALUE;
    return { field, before: beforeValue, after: afterValue, hasChanged: beforeValue !== afterValue };
  });
}

interface AuditChangesCardProps {
  before: AuditSnapshot | null;
  after: AuditSnapshot | null;
}

export function AuditChangesCard({ before, after }: AuditChangesCardProps) {
  if (!before && !after) {
    return (
      <Empty className="border border-solid bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ArrowLeftRight />
          </EmptyMedia>
          <EmptyTitle>Sin datos de antes y después</EmptyTitle>
          <EmptyDescription>
            Esta acción no cambió un registro puntual, no se completó o se hizo antes de que la bitácora los guardara.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const changes = listFieldChanges(before, after);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Antes y después</CardTitle>
        <CardDescription>Cómo estaban los datos justo antes de la acción y cómo quedaron.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dato</TableHead>
              <TableHead>Antes</TableHead>
              <TableHead>Después</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {changes.map((change) => (
              <TableRow key={change.field}>
                <TableCell className="align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{AUDIT_FIELD_LABEL[change.field] ?? change.field}</span>
                    {change.hasChanged && (
                      <Badge className="rounded-full bg-nube px-2 py-1 text-xs font-semibold text-tinta">Cambió</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="align-top whitespace-normal text-muted-foreground">{change.before}</TableCell>
                <TableCell className="align-top whitespace-normal">{change.after}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

import { AUDIT_RESULT_LABEL, AuditResult, findAuditResult } from "@vola/shared";
import { CircleCheck, CircleX, ShieldX, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const RESULT_ICON: Record<AuditResult, LucideIcon> = {
  [AuditResult.Done]: CircleCheck,
  [AuditResult.Denied]: ShieldX,
  [AuditResult.Failed]: CircleX,
};

interface AuditResultChipProps {
  statusCode: number;
}

export function AuditResultChip({ statusCode }: AuditResultChipProps) {
  const result = findAuditResult(statusCode);
  const Icon = RESULT_ICON[result];
  return (
    <Badge className="rounded-full bg-nube px-2 py-1 text-xs font-semibold text-tinta">
      <Icon data-icon="inline-start" />
      {AUDIT_RESULT_LABEL[result]}
    </Badge>
  );
}

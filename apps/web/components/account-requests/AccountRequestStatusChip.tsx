import { ACCOUNT_REQUEST_STATUS_LABEL, AccountRequestStatus } from "@vola/shared";
import { CircleCheck, CircleX, Clock, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const STATUS_ICON: Record<AccountRequestStatus, LucideIcon> = {
  [AccountRequestStatus.Pending]: Clock,
  [AccountRequestStatus.Approved]: CircleCheck,
  [AccountRequestStatus.Rejected]: CircleX,
};

interface AccountRequestStatusChipProps {
  status: AccountRequestStatus;
}

export function AccountRequestStatusChip({ status }: AccountRequestStatusChipProps) {
  const Icon = STATUS_ICON[status];
  return (
    <Badge className="rounded-full bg-nube px-2 py-1 text-xs font-semibold text-tinta">
      <Icon data-icon="inline-start" />
      {ACCOUNT_REQUEST_STATUS_LABEL[status]}
    </Badge>
  );
}

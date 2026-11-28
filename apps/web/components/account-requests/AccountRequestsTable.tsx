import { ACCOUNT_REQUEST_TYPE_LABEL, AccountRequestStatus } from "@vola/shared";
import { UserRoundPlus } from "lucide-react";
import { ListPagination } from "@/components/ListPagination";
import { ViewDetailButton } from "@/components/ViewDetailButton";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/labels";
import { getAccountRequestsPage } from "@/lib/organizations-data";
import { AccountRequestStatusChip } from "./AccountRequestStatusChip";

const EMPTY_MESSAGE: Record<AccountRequestStatus, { title: string; description: string }> = {
  [AccountRequestStatus.Pending]: {
    title: "No hay solicitudes por revisar",
    description: "Cuando un motorista o un comercio pida una cuenta, aparece acá.",
  },
  [AccountRequestStatus.Approved]: {
    title: "Todavía no aprobaste solicitudes",
    description: "Las solicitudes aprobadas quedan registradas acá con quién las revisó.",
  },
  [AccountRequestStatus.Rejected]: {
    title: "No hay solicitudes rechazadas",
    description: "Las solicitudes rechazadas quedan acá con su motivo.",
  },
};

interface AccountRequestsTableProps {
  status: AccountRequestStatus;
  basePath: string;
  page: number;
}

export async function AccountRequestsTable({ status, basePath, page }: AccountRequestsTableProps) {
  const requests = await getAccountRequestsPage(status, page);
  const isPending = status === AccountRequestStatus.Pending;

  if (requests.totalItems === 0) {
    const message = EMPTY_MESSAGE[status];
    return (
      <Empty className="border border-solid bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UserRoundPlus />
          </EmptyMedia>
          <EmptyTitle>{message.title}</EmptyTitle>
          <EmptyDescription>{message.description}</EmptyDescription>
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
              <TableHead>Tipo</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Comercio</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>País</TableHead>
              <TableHead>{isPending ? "Enviada" : "Revisada"}</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.items.map((request) => (
              <TableRow key={request.id}>
                <TableCell>{ACCOUNT_REQUEST_TYPE_LABEL[request.type]}</TableCell>
                <TableCell className="font-semibold">{request.name}</TableCell>
                <TableCell>{request.businessName ?? "—"}</TableCell>
                <TableCell>{request.email}</TableCell>
                <TableCell>{request.countryName}</TableCell>
                <TableCell>{formatDateTime(request.reviewedAt ?? request.createdAt)}</TableCell>
                <TableCell>
                  <AccountRequestStatusChip status={request.status} />
                </TableCell>
                <TableCell className="text-right">
                  <ViewDetailButton href={`/solicitudes/${request.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ListPagination basePath={basePath} page={page} totalPages={requests.totalPages} />
    </div>
  );
}

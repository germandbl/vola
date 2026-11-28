import { ACCOUNT_REQUEST_TYPE_LABEL, AccountRequestStatus, AccountRequestType, formatRequestCode, type AccountRequestDetail } from "@vola/shared";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/labels";
import { getAccountRequest } from "@/lib/organizations-data";
import { AccountRequestDocuments } from "./AccountRequestDocuments";
import { AccountRequestStatusChip } from "./AccountRequestStatusChip";
import { ApproveAccountRequestDialog } from "./ApproveAccountRequestDialog";
import { RejectAccountRequestDialog } from "./RejectAccountRequestDialog";

const APPROVAL_RESULT: Record<AccountRequestType, string> = {
  [AccountRequestType.Merchant]: "Al aprobar se crea la organización y su administrador con el email y la contraseña de la solicitud.",
  [AccountRequestType.Driver]: "Al aprobar se crea un motorista de Volá!. Después elegí qué comercios atiende en Motoristas.",
};

function describeReview(request: AccountRequestDetail): string {
  if (!request.reviewedAt) return "Todavía no se ha revisado";
  return `${formatDateTime(request.reviewedAt)} · ${request.reviewedByName ?? "Volá!"}`;
}

function findTitle(request: AccountRequestDetail): string {
  if (request.businessName) return request.businessName;
  return request.name;
}

interface AccountRequestDetailContentProps {
  requestId: number;
}

export async function AccountRequestDetailContent({ requestId }: AccountRequestDetailContentProps) {
  const request = await getAccountRequest(requestId);
  const isPending = request.status === AccountRequestStatus.Pending;
  const details = [
    { label: "Tipo", value: ACCOUNT_REQUEST_TYPE_LABEL[request.type] },
    { label: "Nombre", value: request.name },
    { label: "Email", value: request.email },
    { label: "Teléfono", value: request.phoneNumber },
    { label: "País", value: request.countryName },
    { label: "Código", value: formatRequestCode(request.code) },
    { label: "Enviada", value: formatDateTime(request.createdAt) },
    { label: "Revisión", value: describeReview(request) },
  ];

  return (
    <>
      <PageHeader
        title={findTitle(request)}
        description={isPending ? APPROVAL_RESULT[request.type] : undefined}
        action={
          isPending && (
            <div className="flex flex-wrap gap-2">
              <RejectAccountRequestDialog requestId={request.id} />
              <ApproveAccountRequestDialog requestId={request.id} name={findTitle(request)} />
            </div>
          )
        }
      />
      <Card>
        <CardContent className="flex flex-col gap-6">
          <AccountRequestStatusChip status={request.status} />
          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {details.map((detail) => (
              <div key={detail.label} className="flex flex-col gap-1">
                <dt className="text-sm text-muted-foreground">{detail.label}</dt>
                <dd className="font-semibold break-words">{detail.value}</dd>
              </div>
            ))}
          </dl>
          {request.rejectionReason && (
            <div className="flex flex-col gap-1 rounded-lg bg-bruma p-4">
              <p className="text-sm font-semibold">Motivo del rechazo</p>
              <p>{request.rejectionReason}</p>
            </div>
          )}
        </CardContent>
      </Card>
      {request.documents.length > 0 && (
        <AccountRequestDocuments requestId={request.id} documents={request.documents} />
      )}
    </>
  );
}

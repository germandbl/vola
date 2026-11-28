import { AccountRequestStatus, AccountRequestType, type PublicAccountRequestStatus } from "@vola/shared";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/labels";
import { AccountRequestStatusChip } from "./AccountRequestStatusChip";
import { RequestCodeTicket } from "./RequestCodeTicket";

interface StatusMessage {
  title: string;
  description: string;
  action?: { href: string; label: string };
}

function findStatusMessage(request: PublicAccountRequestStatus): StatusMessage {
  if (request.status === AccountRequestStatus.Pending) {
    return {
      title: `Estamos revisando tu solicitud, ${request.firstName}.`,
      description: "La respuesta aparece acá mismo. Volvé con tu código cuando querás.",
    };
  }
  if (request.status === AccountRequestStatus.Rejected) {
    return {
      title: "No pudimos aprobar tu solicitud.",
      description: "Podés corregir lo que te pedimos y enviar otra.",
      action: { href: "/solicitar-cuenta", label: "Enviar otra solicitud" },
    };
  }
  if (request.type === AccountRequestType.Driver) {
    return {
      title: "Tu cuenta de motorista está lista.",
      description: "Abrí la app de Volá! y entrá con tu email y tu contraseña.",
    };
  }
  return {
    title: "Tu cuenta está lista.",
    description: "Entrá al panel con tu email y tu contraseña.",
    action: { href: "/login", label: "Iniciar sesión" },
  };
}

interface PublicRequestStatusProps {
  request: PublicAccountRequestStatus;
}

export function PublicRequestStatus({ request }: PublicRequestStatusProps) {
  const message = findStatusMessage(request);
  return (
    <div className="flex flex-col gap-6">
      <RequestCodeTicket code={request.code} />
      <Card>
        <CardContent className="flex flex-col gap-4">
          <AccountRequestStatusChip status={request.status} />
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">{message.title}</h2>
            <p className="text-muted-foreground">{message.description}</p>
          </div>
          {request.rejectionReason && (
            <div className="flex flex-col gap-1 rounded-lg bg-bruma p-4">
              <p className="text-sm font-semibold">Motivo</p>
              <p>{request.rejectionReason}</p>
            </div>
          )}
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Enviada</dt>
              <dd className="font-semibold">{formatDateTime(request.submittedAt)}</dd>
            </div>
            {request.reviewedAt && (
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">Revisada</dt>
                <dd className="font-semibold">{formatDateTime(request.reviewedAt)}</dd>
              </div>
            )}
          </dl>
          {message.action && (
            <Button asChild className="self-start">
              <Link href={message.action.href}>{message.action.label}</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

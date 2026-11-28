"use client";

import { CircleX } from "lucide-react";
import { useState } from "react";
import { FormErrorAlert } from "@/components/FormErrorAlert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useAccountRequestReview } from "@/hooks/use-account-request-review";
import { rejectAccountRequest } from "@/lib/account-request-review-actions";

interface RejectAccountRequestDialogProps {
  requestId: number;
}

export function RejectAccountRequestDialog({ requestId }: RejectAccountRequestDialogProps) {
  const dialog = useAccountRequestReview();
  const [reason, setReason] = useState("");
  const fieldId = `rejection-reason-${requestId}`;

  return (
    <Dialog open={dialog.isOpen} onOpenChange={dialog.changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <CircleX data-icon="inline-start" />
          Rechazar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rechazar la solicitud</DialogTitle>
          <DialogDescription>
            No se crea la cuenta. La persona ve el motivo en la página de estado y puede enviar otra solicitud.
          </DialogDescription>
        </DialogHeader>
        {dialog.error && <FormErrorAlert message={dialog.error} />}
        <Field>
          <FieldLabel htmlFor={fieldId}>Motivo</FieldLabel>
          <Textarea
            id={fieldId}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Ej. La foto de la licencia no se lee. Subila otra vez con buena luz."
          />
        </Field>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Volver</Button>
          </DialogClose>
          <Button
            disabled={dialog.isPending}
            onClick={() => dialog.review(() => rejectAccountRequest(requestId, { reason }))}
          >
            {dialog.isPending && <Spinner data-icon="inline-start" />}
            {dialog.isPending ? "Rechazando…" : "Rechazar solicitud"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { CircleCheck } from "lucide-react";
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
import { Spinner } from "@/components/ui/spinner";
import { useAccountRequestReview } from "@/hooks/use-account-request-review";
import { approveAccountRequest } from "@/lib/account-request-review-actions";

interface ApproveAccountRequestDialogProps {
  requestId: number;
  name: string;
}

export function ApproveAccountRequestDialog({ requestId, name }: ApproveAccountRequestDialogProps) {
  const dialog = useAccountRequestReview();

  return (
    <Dialog open={dialog.isOpen} onOpenChange={dialog.changeOpen}>
      <DialogTrigger asChild>
        <Button>
          <CircleCheck data-icon="inline-start" />
          Aprobar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Aprobar la solicitud de {name}</DialogTitle>
          <DialogDescription>
            Se crea la cuenta y ya puede iniciar sesión. Lo ve en la página de estado de su solicitud.
          </DialogDescription>
        </DialogHeader>
        {dialog.error && <FormErrorAlert message={dialog.error} />}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Volver</Button>
          </DialogClose>
          <Button disabled={dialog.isPending} onClick={() => dialog.review(() => approveAccountRequest(requestId))}>
            {dialog.isPending && <Spinner data-icon="inline-start" />}
            {dialog.isPending ? "Aprobando…" : "Aprobar solicitud"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

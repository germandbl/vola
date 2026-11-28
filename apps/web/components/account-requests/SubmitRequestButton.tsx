import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface SubmitRequestButtonProps {
  isPending: boolean;
}

export function SubmitRequestButton({ isPending }: SubmitRequestButtonProps) {
  return (
    <Button type="submit" disabled={isPending} className="w-full sm:w-auto sm:self-start">
      {isPending && <Spinner data-icon="inline-start" />}
      {isPending ? "Enviando…" : "Enviar solicitud"}
    </Button>
  );
}

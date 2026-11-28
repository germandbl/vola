import { useState, useTransition } from "react";
import type { ReviewResult } from "@/lib/account-request-review-actions";

// Abre el diálogo, corre la revisión y lo cierra solo si salió bien; si no, deja el error a la vista.
export function useAccountRequestReview() {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function changeOpen(nextIsOpen: boolean) {
    setIsOpen(nextIsOpen);
    setError(undefined);
  }

  function review(sendReview: () => Promise<ReviewResult>) {
    setError(undefined);
    startTransition(async () => {
      const result = await sendReview();
      setError(result.error);
      if (result.isDone) setIsOpen(false);
    });
  }

  return { isOpen, error, isPending, changeOpen, review };
}

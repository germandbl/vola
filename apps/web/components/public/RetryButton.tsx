"use client";

import { Button } from "@/components/ui/button";

export function RetryButton() {
  return (
    <Button className="self-start" onClick={() => window.location.reload()}>
      Probar de nuevo
    </Button>
  );
}

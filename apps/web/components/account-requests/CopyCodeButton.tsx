"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

interface CopyCodeButtonProps {
  code: string;
}

export function CopyCodeButton({ code }: CopyCodeButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  async function copyCode() {
    await navigator.clipboard.writeText(code);
    setIsCopied(true);
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={copyCode}>
      {isCopied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
      {isCopied ? "Copiado" : "Copiar código"}
    </Button>
  );
}

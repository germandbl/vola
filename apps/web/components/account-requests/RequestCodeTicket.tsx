import { formatRequestCode } from "@vola/shared";
import { CopyCodeButton } from "./CopyCodeButton";

interface RequestCodeTicketProps {
  code: string;
}

// El código es lo único que la persona tiene que guardar: va grande, como el número de guía de un envío.
export function RequestCodeTicket({ code }: RequestCodeTicketProps) {
  const formattedCode = formatRequestCode(code);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-cielo p-4 text-tinta sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">Código de tu solicitud</p>
        <p className="text-4xl font-extrabold tracking-wide tabular-nums">{formattedCode}</p>
      </div>
      <CopyCodeButton code={formattedCode} />
    </div>
  );
}

import type { Report } from "@vola/shared";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildListHref } from "@/lib/list-query";

interface DownloadReportButtonProps {
  report: Report;
  period: { from: string; to: string };
}

export function DownloadReportButton({ report, period }: DownloadReportButtonProps) {
  return (
    <Button asChild variant="outline">
      <a href={buildListHref(`/reportes/excel/${report}`, period)} download>
        <FileSpreadsheet data-icon="inline-start" />
        Descargar Excel
      </a>
    </Button>
  );
}

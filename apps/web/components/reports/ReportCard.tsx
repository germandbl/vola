import type { Report } from "@vola/shared";
import type { ReactNode } from "react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DownloadReportButton } from "./DownloadReportButton";

interface ReportCardProps {
  title: string;
  description: string;
  report: Report;
  period: { from: string; to: string };
  children?: ReactNode;
}

export function ReportCard({ title, description, report, period, children }: ReportCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>
          <DownloadReportButton report={report} period={period} />
        </CardAction>
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
    </Card>
  );
}

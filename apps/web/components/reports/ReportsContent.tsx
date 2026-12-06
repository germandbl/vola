import { Report, canViewOrders, findReportPeriodIssue, reportQuerySchema } from "@vola/shared";
import { notFound } from "next/navigation";
import { FormErrorAlert } from "@/components/FormErrorAlert";
import { PageHeader } from "@/components/PageHeader";
import { ListFilters } from "@/components/filters/ListFilters";
import { getCurrentUser } from "@/lib/current-user";
import { formatDateRange, formatOrderCount } from "@/lib/labels";
import { readListQuery } from "@/lib/list-query";
import { getBranchReport, getDriverReport } from "@/lib/organizations-data";
import { BranchReportTable } from "./BranchReportTable";
import { DriverReportTable } from "./DriverReportTable";
import { ReportCard } from "./ReportCard";

const BASE_PATH = "/reportes";
const PAGE_DESCRIPTION = "Ventas y entregas de las órdenes creadas en el período que elijas.";

interface ReportsContentProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function ReportsContent({ searchParams }: ReportsContentProps) {
  const currentUser = await getCurrentUser();
  if (!canViewOrders(currentUser)) notFound();
  const query = await readListQuery(reportQuerySchema, searchParams);
  const periodIssue = query.from && query.to ? findReportPeriodIssue(query.from, query.to) : null;

  if (periodIssue) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Reportes" description={PAGE_DESCRIPTION} />
        <ListFilters basePath={BASE_PATH} filters={query} hasDateRange />
        <FormErrorAlert message={periodIssue} />
      </div>
    );
  }

  const [branchReport, driverReport] = await Promise.all([getBranchReport(query), getDriverReport(query)]);
  // Sin fechas en la URL, la API usa el mes en curso; los campos muestran ese período.
  const period = { from: branchReport.from, to: branchReport.to };
  const orderCount = branchReport.rows.reduce((sum, row) => sum + row.orderCount, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reportes" description={PAGE_DESCRIPTION} />
      <ListFilters basePath={BASE_PATH} filters={period} hasDateRange />
      <p className="text-sm text-muted-foreground">
        {formatDateRange(period.from, period.to)} · {formatOrderCount(orderCount)}
      </p>
      <ReportCard
        title="Ventas por sucursal"
        description="Órdenes, ventas entregadas y cargos de Volá! de cada sucursal."
        report={Report.Branches}
        period={period}
      >
        <BranchReportTable rows={branchReport.rows} />
      </ReportCard>
      <ReportCard
        title="Entregas por motorista"
        description="Cuánto entregó cada motorista, qué distancia recorrió y cuánto efectivo cobró."
        report={Report.Drivers}
        period={period}
      >
        <DriverReportTable rows={driverReport.rows} />
      </ReportCard>
      <ReportCard
        title="Detalle de órdenes"
        description="Una fila por orden con cliente, montos, motorista y estado, para revisar o cruzar en Excel."
        report={Report.Orders}
        period={period}
      />
    </div>
  );
}

import {
  REPORT_LABEL,
  Report,
  branchReportSchema,
  driverReportSchema,
  orderReportSchema,
  reportQuerySchema,
  reportSchema,
  type ReportQuery,
} from "@vola/shared";
import type { NextRequest } from "next/server";
import writeXlsxFile from "write-excel-file/node";
import { fetchWithSession } from "@/lib/api-fetch";
import { toQueryString } from "@/lib/list-query";
import { BRANCH_REPORT_COLUMNS, DRIVER_REPORT_COLUMNS, ORDER_REPORT_COLUMNS } from "@/lib/report-sheets";

const EXCEL_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const FILE_NAME: Record<Report, string> = {
  [Report.Orders]: "ordenes",
  [Report.Branches]: "ventas-por-sucursal",
  [Report.Drivers]: "entregas-por-motorista",
};

async function writeReport(report: Report, body: unknown): Promise<{ file: Buffer; from: string; to: string }> {
  const options = { sheet: REPORT_LABEL[report], stickyRowsCount: 1 };
  if (report === Report.Orders) {
    const { rows, from, to } = orderReportSchema.parse(body);
    return { file: await writeXlsxFile(rows, { ...options, columns: ORDER_REPORT_COLUMNS }).toBuffer(), from, to };
  }
  if (report === Report.Branches) {
    const { rows, from, to } = branchReportSchema.parse(body);
    return { file: await writeXlsxFile(rows, { ...options, columns: BRANCH_REPORT_COLUMNS }).toBuffer(), from, to };
  }
  const { rows, from, to } = driverReportSchema.parse(body);
  return { file: await writeXlsxFile(rows, { ...options, columns: DRIVER_REPORT_COLUMNS }).toBuffer(), from, to };
}

// La API revisa los permisos y arma los datos; acá solo se convierten a Excel, porque el navegador no tiene el token.
export async function GET(request: NextRequest, context: RouteContext<"/reportes/excel/[report]">) {
  const parsedReport = reportSchema.safeParse((await context.params).report);
  if (!parsedReport.success) {
    return new Response("Este reporte no existe.", { status: 404 });
  }
  const report = parsedReport.data;
  const query: ReportQuery = reportQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
  const response = await fetchWithSession(`/reports/${report}?${toQueryString(query)}`);
  if (!response.ok) {
    return new Response("No pudimos armar el reporte. Probá de nuevo.", { status: response.status });
  }
  const { file, from, to } = await writeReport(report, await response.json());
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": EXCEL_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="${FILE_NAME[report]}-${from}-al-${to}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}

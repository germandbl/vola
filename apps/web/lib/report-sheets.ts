import "server-only";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  REGION_UTC_OFFSET_HOURS,
  type BranchReportRow,
  type DriverReportRow,
  type OrderReportRow,
} from "@vola/shared";
import type { Column } from "write-excel-file/node";

const MONEY_FORMAT = "#,##0.00";
const DISTANCE_FORMAT = "#,##0.0";
const DATE_TIME_FORMAT = "dd/mm/yyyy hh:mm";
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

// Excel no guarda zona horaria: se escribe la hora de la región para que coincida con la del panel.
function toRegionDateTime(isoDate: string): Date {
  return new Date(Date.parse(isoDate) + REGION_UTC_OFFSET_HOURS * MILLISECONDS_PER_HOUR);
}

function header(text: string) {
  return { value: text, fontWeight: "bold" as const };
}

function money(amount: number) {
  return { value: amount, format: MONEY_FORMAT };
}

// Una celda con formato no puede ir vacía: sin valor, va sin formato.
function distance(distanceKm: number | null) {
  if (distanceKm === null) return {};
  return { value: distanceKm, format: DISTANCE_FORMAT };
}

function dateTime(isoDate: string | null) {
  if (isoDate === null) return {};
  return { value: toRegionDateTime(isoDate), format: DATE_TIME_FORMAT };
}

export const ORDER_REPORT_COLUMNS: Column<OrderReportRow>[] = [
  { header: header("Orden"), cell: (row) => ({ value: row.id }), width: 8 },
  { header: header("Creada"), cell: (row) => dateTime(row.createdAt), width: 17 },
  { header: header("Organización"), cell: (row) => ({ value: row.organizationName }), width: 24 },
  { header: header("Comercio"), cell: (row) => ({ value: row.merchantName }), width: 24 },
  { header: header("Sucursal"), cell: (row) => ({ value: row.branchName }), width: 18 },
  { header: header("Cliente"), cell: (row) => ({ value: row.customerName }), width: 22 },
  { header: header("Teléfono"), cell: (row) => ({ value: row.customerPhone }), width: 16 },
  { header: header("Dirección"), cell: (row) => ({ value: row.deliveryAddress }), width: 32 },
  { header: header("Estado"), cell: (row) => ({ value: ORDER_STATUS_LABEL[row.status] }), width: 18 },
  { header: header("Pago"), cell: (row) => ({ value: PAYMENT_METHOD_LABEL[row.paymentMethod] }), width: 10 },
  { header: header("Moneda"), cell: (row) => ({ value: row.currency ?? undefined }), width: 8 },
  { header: header("Subtotal"), cell: (row) => money(row.subtotal), width: 12 },
  { header: header("Envío al cliente"), cell: (row) => money(row.customerDeliveryFee), width: 15 },
  { header: header("Total"), cell: (row) => money(row.total), width: 12 },
  { header: header("Cargo de Volá!"), cell: (row) => money(row.volaDeliveryFee), width: 14 },
  { header: header("Motorista"), cell: (row) => ({ value: row.driverName ?? undefined }), width: 22 },
  {
    header: header("Distancia (km)"),
    cell: (row) => distance(row.distanceKm),
    width: 14,
  },
  { header: header("Terminada"), cell: (row) => dateTime(row.finishedAt), width: 17 },
  { header: header("Motivo de cancelación"), cell: (row) => ({ value: row.cancellationReason ?? undefined }), width: 32 },
];

export const BRANCH_REPORT_COLUMNS: Column<BranchReportRow>[] = [
  { header: header("Organización"), cell: (row) => ({ value: row.organizationName }), width: 24 },
  { header: header("Comercio"), cell: (row) => ({ value: row.merchantName }), width: 24 },
  { header: header("Sucursal"), cell: (row) => ({ value: row.branchName }), width: 18 },
  { header: header("Moneda"), cell: (row) => ({ value: row.currency ?? undefined }), width: 8 },
  { header: header("Órdenes"), cell: (row) => ({ value: row.orderCount }), width: 10 },
  { header: header("Entregadas"), cell: (row) => ({ value: row.deliveredCount }), width: 11 },
  { header: header("Canceladas"), cell: (row) => ({ value: row.cancelledCount }), width: 11 },
  { header: header("Ventas"), cell: (row) => money(row.sales), width: 14 },
  { header: header("En efectivo"), cell: (row) => money(row.cashSales), width: 14 },
  { header: header("Con tarjeta"), cell: (row) => money(row.cardSales), width: 14 },
  { header: header("Envíos cobrados al cliente"), cell: (row) => money(row.customerDeliveryFees), width: 24 },
  { header: header("Cargo de Volá!"), cell: (row) => money(row.volaDeliveryFees), width: 14 },
];

export const DRIVER_REPORT_COLUMNS: Column<DriverReportRow>[] = [
  { header: header("Motorista"), cell: (row) => ({ value: row.driverName ?? undefined }), width: 24 },
  { header: header("Organización del motorista"), cell: (row) => ({ value: row.organizationName }), width: 26 },
  { header: header("Moneda"), cell: (row) => ({ value: row.currency ?? undefined }), width: 8 },
  { header: header("Entregadas"), cell: (row) => ({ value: row.deliveredCount }), width: 11 },
  { header: header("Canceladas"), cell: (row) => ({ value: row.cancelledCount }), width: 11 },
  {
    header: header("Distancia (km)"),
    cell: (row) => distance(row.distanceKm),
    width: 14,
  },
  { header: header("Efectivo cobrado"), cell: (row) => money(row.cashCollected), width: 16 },
  {
    header: header("Minutos promedio por entrega"),
    cell: (row) => ({ value: row.averageDeliveryMinutes ?? undefined }),
    width: 27,
  },
];

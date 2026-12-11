import { z } from "zod";
import { dateFilterSchema } from "./list-filters.js";
import { orderStatusSchema, paymentMethodSchema } from "./orders.js";

export const Report = {
  Orders: "orders",
  Branches: "branches",
  Drivers: "drivers",
} as const;

export type Report = (typeof Report)[keyof typeof Report];

export const reportSchema = z.enum(Report);

export const REPORT_LABEL: Record<Report, string> = {
  [Report.Orders]: "Detalle de órdenes",
  [Report.Branches]: "Ventas por sucursal",
  [Report.Drivers]: "Entregas por motorista",
};

// Un año alcanza para cualquier cierre y evita exportar toda la historia en un solo archivo.
export const MAX_REPORT_DAYS = 366;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// Días de la región en que se creó la orden, incluyendo los dos; sin fechas, el mes en curso.
export const reportQuerySchema = z.object({
  from: dateFilterSchema,
  to: dateFilterSchema,
});

export type ReportQuery = z.infer<typeof reportQuerySchema>;

export function findReportPeriodIssue(from: string, to: string): string | null {
  const days = (Date.parse(to) - Date.parse(from)) / MILLISECONDS_PER_DAY + 1;
  if (days < 1) return "La fecha de inicio tiene que ser antes de la fecha final.";
  if (days > MAX_REPORT_DAYS) return "Elegí un período de hasta un año.";
  return null;
}

const reportPeriodSchema = z.object({
  from: z.string(),
  to: z.string(),
});

export const orderReportRowSchema = z.object({
  id: z.number(),
  createdAt: z.string(),
  organizationName: z.string(),
  merchantName: z.string(),
  branchName: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  deliveryAddress: z.string(),
  status: orderStatusSchema,
  paymentMethod: paymentMethodSchema,
  currency: z.string().nullable(),
  subtotal: z.number(),
  customerDeliveryFee: z.number(),
  total: z.number(),
  volaDeliveryFee: z.number(),
  driverName: z.string().nullable(),
  distanceKm: z.number().nullable(),
  // Cuándo terminó: entregada o cancelada; null mientras sigue activa.
  finishedAt: z.string().nullable(),
  cancellationReason: z.string().nullable(),
});

export type OrderReportRow = z.infer<typeof orderReportRowSchema>;

export const branchReportRowSchema = z.object({
  branchId: z.number(),
  organizationName: z.string(),
  merchantName: z.string(),
  branchName: z.string(),
  currency: z.string().nullable(),
  orderCount: z.number(),
  deliveredCount: z.number(),
  cancelledCount: z.number(),
  // Solo cuentan las entregadas: una cancelada no se cobró.
  sales: z.number(),
  cashSales: z.number(),
  cardSales: z.number(),
  customerDeliveryFees: z.number(),
  volaDeliveryFees: z.number(),
});

export type BranchReportRow = z.infer<typeof branchReportRowSchema>;

export const driverReportRowSchema = z.object({
  driverId: z.number(),
  driverName: z.string(),
  organizationName: z.string(),
  currency: z.string().nullable(),
  deliveredCount: z.number(),
  cancelledCount: z.number(),
  distanceKm: z.number(),
  cashCollected: z.number(),
  // Desde que se le asignó la orden hasta que la entregó.
  averageDeliveryMinutes: z.number().nullable(),
});

export type DriverReportRow = z.infer<typeof driverReportRowSchema>;

export const orderReportSchema = reportPeriodSchema.extend({
  rows: z.array(orderReportRowSchema),
});

export type OrderReport = z.infer<typeof orderReportSchema>;

export const branchReportSchema = reportPeriodSchema.extend({
  rows: z.array(branchReportRowSchema),
});

export type BranchReport = z.infer<typeof branchReportSchema>;

export const driverReportSchema = reportPeriodSchema.extend({
  rows: z.array(driverReportRowSchema),
});

export type DriverReport = z.infer<typeof driverReportSchema>;

export const currencyAmountSchema = z.object({
  currency: z.string().nullable(),
  amount: z.number(),
});

export type CurrencyAmount = z.infer<typeof currencyAmountSchema>;

export const dailyDeliveriesSchema = z.object({
  date: z.string(),
  deliveredCount: z.number(),
});

export type DailyDeliveries = z.infer<typeof dailyDeliveriesSchema>;

export const topBranchSchema = z.object({
  branchId: z.number(),
  merchantName: z.string(),
  branchName: z.string(),
  deliveredCount: z.number(),
});

export type TopBranch = z.infer<typeof topBranchSchema>;

// Embudo del mes: de las órdenes creadas, cuántas llegaron a cada paso del recorrido.
export const orderFunnelSchema = z.object({
  createdCount: z.number(),
  assignedCount: z.number(),
  pickedUpCount: z.number(),
  deliveredCount: z.number(),
});

export type OrderFunnel = z.infer<typeof orderFunnelSchema>;

// La métrica clave de Volá!: de cada 100 órdenes que entran, cuántas llegan al cliente.
export function calculateDeliveryRatePercent(funnel: OrderFunnel): number | null {
  if (funnel.createdCount === 0) return null;
  return Math.round((funnel.deliveredCount / funnel.createdCount) * 100);
}

export const DASHBOARD_DAYS = 14;
export const DASHBOARD_TOP_BRANCHES = 5;

export const dashboardSchema = z.object({
  today: z.object({
    orderCount: z.number(),
    deliveredCount: z.number(),
    cancelledCount: z.number(),
    sales: z.array(currencyAmountSchema),
  }),
  activeCount: z.number(),
  withoutDriverCount: z.number(),
  driversOnRouteCount: z.number(),
  // Solo para quien revisa solicitudes; null para los demás.
  pendingAccountRequestCount: z.number().nullable(),
  dailyDeliveries: z.array(dailyDeliveriesSchema),
  topBranchesThisMonth: z.array(topBranchSchema),
  funnelThisMonth: orderFunnelSchema,
});

export type Dashboard = z.infer<typeof dashboardSchema>;

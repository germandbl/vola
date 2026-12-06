import { z } from "zod";
import { enumFilterSchema, searchFilterSchema } from "./list-filters.js";
import { paginationQuerySchema } from "./pagination.js";

// Cada acción es el método y la ruta de la API que la hace; la API registra solo estas.
export const AuditAction = {
  Login: "POST /auth/login",
  Logout: "POST /auth/logout",
  CreateOrganization: "POST /organizations",
  UpdateOrganization: "PATCH /organizations/:organizationId",
  CreateUser: "POST /organizations/:organizationId/users",
  UpdateUserPermissions: "PUT /organizations/:organizationId/users/:userId/permissions",
  SaveSoftwareContract: "PUT /organizations/:organizationId/software-contract",
  CreateMerchant: "POST /organizations/:organizationId/merchants",
  UpdateMerchant: "PATCH /merchants/:merchantId",
  CreateBranch: "POST /merchants/:merchantId/branches",
  UpdateBranch: "PATCH /branches/:branchId",
  SaveDeliveryFeeRate: "PUT /merchants/:merchantId/delivery-fee-rate",
  SaveOrderCountFeeRate: "PUT /merchants/:merchantId/order-count-fee-rate",
  SaveDeliveryFeeBasis: "PUT /merchants/:merchantId/delivery-fee-basis",
  CreateDriver: "POST /drivers",
  UpdateDriverMerchants: "PUT /drivers/:driverId/merchants",
  CreateOrder: "POST /orders",
  AssignDriver: "PUT /orders/:orderId/driver",
  ReassignDriver: "PUT /orders/:orderId/reassign",
  ReleaseDriver: "DELETE /orders/:orderId/driver",
  ChangeOrderStatus: "PUT /orders/:orderId/status",
  ChangeOrderPreparation: "PUT /orders/:orderId/preparation",
  CompleteOrder: "PUT /orders/:orderId/complete",
  CancelOrder: "PUT /orders/:orderId/cancel",
  SettleDriverCash: "POST /settlements/drivers/:driverId",
  SettleMerchantCash: "POST /settlements/merchants/:organizationId",
  CreateInvoice: "POST /invoices/pending/:organizationId",
  CreateSoftwareInvoice: "POST /invoices/software/pending/:organizationId",
  MarkInvoicePaid: "POST /invoices/:invoiceId/payment",
  SubmitMerchantAccountRequest: "POST /account-requests/merchant",
  SubmitDriverAccountRequest: "POST /account-requests/driver",
  ApproveAccountRequest: "POST /account-requests/:requestId/approval",
  RejectAccountRequest: "POST /account-requests/:requestId/rejection",
  // Ver un documento de identidad también se registra, aunque no cambie nada.
  OpenAccountRequestDocument: "GET /account-requests/:requestId/documents/:documentId",
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const auditActionSchema = z.enum(AuditAction);

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  [AuditAction.Login]: "Inició sesión",
  [AuditAction.Logout]: "Cerró sesión",
  [AuditAction.CreateOrganization]: "Creó una organización",
  [AuditAction.UpdateOrganization]: "Editó una organización",
  [AuditAction.CreateUser]: "Creó un usuario",
  [AuditAction.UpdateUserPermissions]: "Cambió permisos de un usuario",
  [AuditAction.SaveSoftwareContract]: "Guardó un contrato de software",
  [AuditAction.CreateMerchant]: "Creó un comercio",
  [AuditAction.UpdateMerchant]: "Editó un comercio",
  [AuditAction.CreateBranch]: "Creó una sucursal",
  [AuditAction.UpdateBranch]: "Editó una sucursal",
  [AuditAction.SaveDeliveryFeeRate]: "Cambió la tarifa de envío",
  [AuditAction.SaveOrderCountFeeRate]: "Cambió la tarifa por órdenes",
  [AuditAction.SaveDeliveryFeeBasis]: "Cambió la forma de cobrar el envío",
  [AuditAction.CreateDriver]: "Creó un motorista",
  [AuditAction.UpdateDriverMerchants]: "Cambió los comercios de un motorista",
  [AuditAction.CreateOrder]: "Creó una orden",
  [AuditAction.AssignDriver]: "Asignó un motorista",
  [AuditAction.ReassignDriver]: "Reasignó un motorista",
  [AuditAction.ReleaseDriver]: "Liberó una orden",
  [AuditAction.ChangeOrderStatus]: "Cambió el estado de una orden",
  [AuditAction.ChangeOrderPreparation]: "Cambió la preparación de una orden",
  [AuditAction.CompleteOrder]: "Completó una orden",
  [AuditAction.CancelOrder]: "Canceló una orden",
  [AuditAction.SettleDriverCash]: "Liquidó efectivo de un motorista",
  [AuditAction.SettleMerchantCash]: "Liquidó efectivo de un comercio",
  [AuditAction.CreateInvoice]: "Generó una factura de envíos",
  [AuditAction.CreateSoftwareInvoice]: "Generó una factura de software",
  [AuditAction.MarkInvoicePaid]: "Registró el pago de una factura",
  [AuditAction.SubmitMerchantAccountRequest]: "Pidió una cuenta de comercio",
  [AuditAction.SubmitDriverAccountRequest]: "Pidió una cuenta de motorista",
  [AuditAction.ApproveAccountRequest]: "Aprobó una solicitud de cuenta",
  [AuditAction.RejectAccountRequest]: "Rechazó una solicitud de cuenta",
  [AuditAction.OpenAccountRequestDocument]: "Abrió un documento de solicitud",
};

export const AuditResult = {
  Done: "done",
  Denied: "denied",
  Failed: "failed",
} as const;

export type AuditResult = (typeof AuditResult)[keyof typeof AuditResult];

export const AUDIT_RESULT_LABEL: Record<AuditResult, string> = {
  [AuditResult.Done]: "Hecho",
  [AuditResult.Denied]: "Rechazado",
  [AuditResult.Failed]: "Falló",
};

const HTTP_BAD_REQUEST = 400;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY_REQUESTS = 429;
const DENIED_STATUS_CODES = [HTTP_UNAUTHORIZED, HTTP_FORBIDDEN, HTTP_TOO_MANY_REQUESTS];

export function findAuditResult(statusCode: number): AuditResult {
  if (statusCode < HTTP_BAD_REQUEST) return AuditResult.Done;
  if (DENIED_STATUS_CODES.includes(statusCode)) return AuditResult.Denied;
  return AuditResult.Failed;
}

export const AUDIT_DETAIL_LABEL: Record<string, string> = {
  organizationId: "Organización",
  userId: "Usuario",
  merchantId: "Comercio",
  branchId: "Sucursal",
  driverId: "Motorista",
  orderId: "Orden",
  invoiceId: "Factura",
  requestId: "Solicitud",
  documentId: "Documento",
  email: "Email",
};

export const auditLogListQuerySchema = paginationQuerySchema.extend({
  action: enumFilterSchema(AuditAction),
  // Nombre o email de quien hizo la acción.
  search: searchFilterSchema,
});

export type AuditLogListQuery = z.infer<typeof auditLogListQuerySchema>;

export const auditLogSummarySchema = z.object({
  id: z.number(),
  createdAt: z.string(),
  action: auditActionSchema,
  statusCode: z.number(),
  userName: z.string().nullable(),
  userEmail: z.string().nullable(),
  organizationName: z.string().nullable(),
  details: z.record(z.string(), z.string()),
});

export type AuditLogSummary = z.infer<typeof auditLogSummarySchema>;

// Cómo estaba la cosa que se cambió, ya en texto: los ids van como nombres y los montos con su moneda.
export const auditSnapshotSchema = z.record(z.string(), z.string());

export type AuditSnapshot = z.infer<typeof auditSnapshotSchema>;

export const AUDIT_FIELD_LABEL: Record<string, string> = {
  name: "Nombre",
  email: "Email",
  phoneNumber: "Teléfono",
  country: "País",
  role: "Rol",
  permissions: "Permisos",
  organization: "Organización",
  merchant: "Comercio",
  branch: "Sucursal",
  address: "Dirección",
  openingHours: "Horario",
  contactName: "Contacto",
  contactEmail: "Email de contacto",
  contactPhone: "Teléfono de contacto",
  deliveryFeeBasis: "Cobro del envío",
  deliveryFeeRate: "Tarifa por distancia",
  orderCountFeeRate: "Tarifa por pedidos del mes",
  merchants: "Comercios",
  customer: "Cliente",
  deliveryAddress: "Dirección de entrega",
  status: "Estado",
  preparation: "Preparación",
  driver: "Motorista",
  paymentMethod: "Forma de pago",
  subtotal: "Subtotal",
  customerDeliveryFee: "Envío al cliente",
  volaDeliveryFee: "Envío de Volá!",
  total: "Total",
  cancellationReason: "Motivo de cancelación",
  type: "Tipo",
  period: "Periodo",
  amount: "Monto",
  payment: "Pago",
  currency: "Moneda",
  startsOn: "Inicio",
  monthlyFee: "Cuota mensual",
  includedOrders: "Órdenes incluidas",
  extraOrderFee: "Cobro por orden extra",
  code: "Código",
  businessName: "Negocio",
  rejectionReason: "Motivo de rechazo",
};

export const auditLogDetailSchema = auditLogSummarySchema.extend({
  // Los mismos datos de details, pero con el nombre de cada cosa en vez del id.
  namedDetails: z.record(z.string(), z.string()),
  before: auditSnapshotSchema.nullable(),
  after: auditSnapshotSchema.nullable(),
});

export type AuditLogDetail = z.infer<typeof auditLogDetailSchema>;

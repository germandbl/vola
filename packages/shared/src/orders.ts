import { z } from "zod";
import { deliveryFeeBasisSchema, feeAmountSchema } from "./delivery-fees.js";
import { dateFilterSchema, searchFilterSchema } from "./list-filters.js";
import { paginationQuerySchema } from "./pagination.js";
import { phoneNumberSchema } from "./users.js";

export const OrderStatus = {
  New: "new",
  Preparing: "preparing",
  HeadingToBranch: "heading_to_branch",
  AtBranch: "at_branch",
  OnTheWay: "on_the_way",
  Delivered: "delivered",
  Cancelled: "cancelled",
} as const;

export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const orderStatusSchema = z.enum(OrderStatus);

// Textos del chip de estado según DESIGN.md; los usan el panel web y la app de motoristas.
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  [OrderStatus.New]: "Nueva",
  [OrderStatus.Preparing]: "Preparando",
  [OrderStatus.HeadingToBranch]: "En camino a sucursal",
  [OrderStatus.AtBranch]: "En sucursal",
  [OrderStatus.OnTheWay]: "Va volando",
  [OrderStatus.Delivered]: "Entregada",
  [OrderStatus.Cancelled]: "Cancelada",
};

// La preparación la lleva el comercio, en paralelo al recorrido del motorista.
export const PreparationStatus = {
  New: "new",
  Preparing: "preparing",
  Ready: "ready",
} as const;

export type PreparationStatus =
  (typeof PreparationStatus)[keyof typeof PreparationStatus];

export const preparationStatusSchema = z.enum(PreparationStatus);

export const PREPARATION_STATUS_LABEL: Record<PreparationStatus, string> = {
  [PreparationStatus.New]: "Nueva",
  [PreparationStatus.Preparing]: "En preparación",
  [PreparationStatus.Ready]: "Lista para recoger",
};

const NEXT_PREPARATION_STATUS: Record<
  PreparationStatus,
  PreparationStatus | null
> = {
  [PreparationStatus.New]: PreparationStatus.Preparing,
  [PreparationStatus.Preparing]: PreparationStatus.Ready,
  [PreparationStatus.Ready]: null,
};

export function findNextPreparationStatus(
  status: PreparationStatus,
): PreparationStatus | null {
  return NEXT_PREPARATION_STATUS[status];
}

export function getPreparationStatus(
  preparationStartedAt: string | Date | null,
  readyAt: string | Date | null,
): PreparationStatus {
  if (readyAt !== null) return PreparationStatus.Ready;
  if (preparationStartedAt !== null) return PreparationStatus.Preparing;
  return PreparationStatus.New;
}

export const orderPreparationFormSchema = z.object({
  preparationStatus: z.enum([
    PreparationStatus.Preparing,
    PreparationStatus.Ready,
  ]),
});

export type OrderPreparationForm = z.infer<typeof orderPreparationFormSchema>;

// Las órdenes en estos estados son trabajo pendiente del motorista.
export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.New,
  OrderStatus.Preparing,
  OrderStatus.HeadingToBranch,
  OrderStatus.AtBranch,
  OrderStatus.OnTheWay,
];

// Los grupos en que se separa la lista de órdenes: las activas son las que todavía cambian.
export const OrderGroup = {
  Active: "active",
  Completed: "completed",
  Cancelled: "cancelled",
} as const;

export type OrderGroup = (typeof OrderGroup)[keyof typeof OrderGroup];

export const ORDER_GROUP_STATUSES: Record<OrderGroup, OrderStatus[]> = {
  [OrderGroup.Active]: ACTIVE_ORDER_STATUSES,
  [OrderGroup.Completed]: [OrderStatus.Delivered],
  [OrderGroup.Cancelled]: [OrderStatus.Cancelled],
};

export const orderListQuerySchema = paginationQuerySchema.extend({
  group: z.enum(OrderGroup).default(OrderGroup.Active),
  // Número de orden, cliente final, teléfono, comercio u organización.
  search: searchFilterSchema,
  // Días de la región en que se creó la orden, incluyendo los dos.
  from: dateFilterSchema,
  to: dateFilterSchema,
});

export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

// El paso que sigue para el motorista; null cuando la orden ya terminó.
const DRIVER_NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  [OrderStatus.New]: OrderStatus.HeadingToBranch,
  [OrderStatus.Preparing]: OrderStatus.HeadingToBranch,
  [OrderStatus.HeadingToBranch]: OrderStatus.AtBranch,
  [OrderStatus.AtBranch]: OrderStatus.OnTheWay,
  [OrderStatus.OnTheWay]: OrderStatus.Delivered,
  [OrderStatus.Delivered]: null,
  [OrderStatus.Cancelled]: null,
};

export function findDriverNextStatus(status: OrderStatus): OrderStatus | null {
  return DRIVER_NEXT_STATUS[status];
}

// El motorista solo cancela cuando ya va con la orden hacia el cliente.
export function canDriverCancel(status: OrderStatus): boolean {
  return status === OrderStatus.OnTheWay;
}

export function canDriverMoveTo(
  current: OrderStatus,
  next: OrderStatus,
): boolean {
  if (next === OrderStatus.Cancelled) return canDriverCancel(current);
  return findDriverNextStatus(current) === next;
}

const MAX_CANCELLATION_REASON_LENGTH = 300;

const cancellationReasonSchema = z
  .string()
  .trim()
  .min(1, "Escribí el motivo de la cancelación.")
  .max(
    MAX_CANCELLATION_REASON_LENGTH,
    `El motivo no puede pasar de ${MAX_CANCELLATION_REASON_LENGTH} caracteres.`,
  );

export const orderStatusChangeFormSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.enum([
      OrderStatus.HeadingToBranch,
      OrderStatus.AtBranch,
      OrderStatus.OnTheWay,
      OrderStatus.Delivered,
    ]),
  }),
  z.object({
    status: z.literal(OrderStatus.Cancelled),
    cancellationReason: cancellationReasonSchema,
  }),
]);

export type OrderStatusChangeForm = z.infer<typeof orderStatusChangeFormSchema>;

// El comercio o Volá! cancelan con el mismo motivo obligatorio que el motorista.
export const orderCancellationFormSchema = z.object({
  cancellationReason: cancellationReasonSchema,
});

export type OrderCancellationForm = z.infer<typeof orderCancellationFormSchema>;

export const PaymentMethod = {
  Card: "card",
  Cash: "cash",
} as const;

export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const paymentMethodSchema = z.enum(PaymentMethod);

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  [PaymentMethod.Card]: "Tarjeta",
  [PaymentMethod.Cash]: "Efectivo",
};

const MAX_ITEMS = 50;
const MAX_ITEM_QUANTITY = 999;
const CHOOSE_SUGGESTED_ADDRESS = "Buscá la dirección o ubicala en el mapa.";
const HUNDREDTHS_PER_UNIT = 100;

const orderItemFormSchema = z.object({
  name: z.string().trim().min(1, "Escribí el producto."),
  quantity: z
    .number({ error: "Escribí la cantidad." })
    .int("Usá una cantidad entera.")
    .min(1, "La cantidad tiene que ser al menos 1.")
    .max(
      MAX_ITEM_QUANTITY,
      `La cantidad no puede pasar de ${MAX_ITEM_QUANTITY}.`,
    ),
  unitPrice: feeAmountSchema,
});

export type OrderItemForm = z.infer<typeof orderItemFormSchema>;

export const orderFormSchema = z.object({
  branchId: z
    .number({ error: "Elegí la sucursal." })
    .int()
    .positive("Elegí la sucursal."),
  customerName: z.string().trim().min(1, "Escribí el nombre del cliente."),
  customerPhone: phoneNumberSchema,
  deliveryAddress: z.string().trim().min(1, "Escribí la dirección."),
  deliveryLatitude: z.number({ error: CHOOSE_SUGGESTED_ADDRESS }),
  deliveryLongitude: z.number({ error: CHOOSE_SUGGESTED_ADDRESS }),
  items: z
    .array(orderItemFormSchema)
    .min(1, "Agregá al menos un producto.")
    .max(MAX_ITEMS, `Podés agregar hasta ${MAX_ITEMS} productos.`),
  customerDeliveryFee: feeAmountSchema,
  paymentMethod: z.enum(PaymentMethod, { error: "Elegí cómo paga el cliente." }),
});

export type OrderForm = z.infer<typeof orderFormSchema>;

function roundToHundredths(amount: number): number {
  return Math.round(amount * HUNDREDTHS_PER_UNIT) / HUNDREDTHS_PER_UNIT;
}

export function calculateItemTotal(item: OrderItemForm): number {
  return roundToHundredths(item.quantity * item.unitPrice);
}

export function calculateOrderSubtotal(items: OrderItemForm[]): number {
  const subtotal = items.reduce(
    (sum, item) => sum + calculateItemTotal(item),
    0,
  );
  return roundToHundredths(subtotal);
}

export function calculateOrderTotal(
  subtotal: number,
  customerDeliveryFee: number,
): number {
  return roundToHundredths(subtotal + customerDeliveryFee);
}

export const orderDriverSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export type OrderDriver = z.infer<typeof orderDriverSchema>;

export const orderSummarySchema = z.object({
  id: z.number(),
  organizationId: z.number(),
  organizationName: z.string(),
  currency: z.string().nullable(),
  status: orderStatusSchema,
  customerName: z.string(),
  customerPhone: z.string(),
  merchantName: z.string(),
  branchName: z.string(),
  deliveryAddress: z.string(),
  total: z.number(),
  volaDeliveryFee: z.number(),
  deliveryFeeBasis: deliveryFeeBasisSchema,
  distanceKm: z.number().nullable(),
  driver: orderDriverSchema.nullable(),
  statusChangedAt: z.string(),
  cancellationReason: z.string().nullable(),
  createdAt: z.string(),
  preparationStatus: preparationStatusSchema,
  preparationStartedAt: z.string().nullable(),
  readyAt: z.string().nullable(),
});

export type OrderSummary = z.infer<typeof orderSummarySchema>;

export const orderAssignmentFormSchema = z.object({
  driverId: z
    .number({ error: "Elegí un motorista disponible." })
    .int()
    .positive("Elegí un motorista disponible."),
});

export type OrderAssignmentForm = z.infer<typeof orderAssignmentFormSchema>;

// La primera asignación es solo para órdenes Nuevas; para cambiar de motorista está canOrderDriverBeChanged.
export function canOrderBeAssigned(
  status: OrderStatus,
  hasDriver: boolean,
): boolean {
  return status === OrderStatus.New && !hasDriver;
}

export function canOrderDriverBeChanged(
  status: OrderStatus,
  hasDriver: boolean,
): boolean {
  if (!hasDriver) return false;
  return ACTIVE_ORDER_STATUSES.includes(status);
}

export const orderBranchOptionSchema = z.object({
  branchId: z.number(),
  branchName: z.string(),
  merchantName: z.string(),
  organizationName: z.string(),
  currency: z.string().nullable(),
  countryCode: z.string().nullable(),
});

export type OrderBranchOption = z.infer<typeof orderBranchOptionSchema>;

export const driverOrderSchema = z.object({
  id: z.number(),
  status: orderStatusSchema,
  merchantName: z.string(),
  branchName: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  deliveryAddress: z.string(),
  deliveryLatitude: z.number(),
  deliveryLongitude: z.number(),
  total: z.number(),
  currency: z.string().nullable(),
  paymentMethod: paymentMethodSchema,
  assignedAt: z.string(),
  statusChangedAt: z.string(),
  preparationStatus: preparationStatusSchema,
  preparationStartedAt: z.string().nullable(),
  readyAt: z.string().nullable(),
});

export type DriverOrder = z.infer<typeof driverOrderSchema>;

export const driverOrderItemSchema = z.object({
  name: z.string(),
  quantity: z.number(),
});

export const driverOrderDetailSchema = driverOrderSchema.extend({
  branchAddress: z.string(),
  items: z.array(driverOrderItemSchema),
  cancellationReason: z.string().nullable(),
});

export type DriverOrderDetail = z.infer<typeof driverOrderDetailSchema>;

export const orderStatusChangeSchema = z.object({
  status: orderStatusSchema,
  cancellationReason: z.string().nullable(),
  changedByName: z.string(),
  changedAt: z.string(),
});

export type OrderStatusChange = z.infer<typeof orderStatusChangeSchema>;

export const orderDetailItemSchema = z.object({
  name: z.string(),
  quantity: z.number(),
  unitPrice: z.number(),
});

export const orderDetailSchema = orderSummarySchema.extend({
  trackingCode: z.string(),
  paymentMethod: paymentMethodSchema,
  branchAddress: z.string(),
  branchLatitude: z.number(),
  branchLongitude: z.number(),
  deliveryLatitude: z.number(),
  deliveryLongitude: z.number(),
  subtotal: z.number(),
  customerDeliveryFee: z.number(),
  createdByName: z.string(),
  assignedAt: z.string().nullable(),
  items: z.array(orderDetailItemSchema),
  statusHistory: z.array(orderStatusChangeSchema),
});

export type OrderDetail = z.infer<typeof orderDetailSchema>;

export const orderDriverLocationSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  recordedAt: z.string(),
});

export type OrderDriverLocation = z.infer<typeof orderDriverLocationSchema>;

// Lo que ve cualquiera con el enlace de seguimiento: sin datos del cliente, productos ni montos.
export const publicOrderTrackingSchema = z.object({
  merchantName: z.string(),
  status: orderStatusSchema,
  branchLatitude: z.number(),
  branchLongitude: z.number(),
  deliveryLatitude: z.number(),
  deliveryLongitude: z.number(),
  driverFirstName: z.string().nullable(),
  driverLocation: orderDriverLocationSchema.nullable(),
});

export type PublicOrderTracking = z.infer<typeof publicOrderTrackingSchema>;

// El motorista se muestra solo mientras lleva el pedido al cliente; antes y después de esa etapa, no.
export function canTrackOrderDriver(
  status: OrderStatus,
  hasDriver: boolean,
): boolean {
  if (!hasDriver) return false;
  return status === OrderStatus.OnTheWay;
}

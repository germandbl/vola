import { z } from "zod";
import { enumFilterSchema, idFilterSchema, searchFilterSchema } from "./list-filters.js";
import { paginationQuerySchema } from "./pagination.js";
import { orderStatusSchema } from "./orders.js";
import { userFormSchema } from "./users.js";

const merchantIdsSchema = z
  .array(z.number().int().positive())
  .min(1, "Elegí al menos un comercio que atienda.");

export const driverFormSchema = userFormSchema.omit({ role: true }).extend({
  organizationId: z
    .number({ error: "Elegí a quién pertenece el motorista." })
    .int()
    .positive("Elegí a quién pertenece el motorista."),
  // Solo para motoristas de Volá!: un motorista de cliente trabaja en el país de su organización.
  countryId: z.number().int().positive().optional(),
  merchantIds: merchantIdsSchema,
});

export type DriverForm = z.infer<typeof driverFormSchema>;

export const driverMerchantsFormSchema = z.object({
  merchantIds: merchantIdsSchema,
});

export type DriverMerchantsForm = z.infer<typeof driverMerchantsFormSchema>;

export const driverMerchantSchema = z.object({
  id: z.number(),
  name: z.string(),
  organizationId: z.number(),
  organizationName: z.string(),
  countryId: z.number().nullable(),
});

export type DriverMerchant = z.infer<typeof driverMerchantSchema>;

export const driverOwnerSchema = z.object({
  id: z.number(),
  name: z.string(),
  isPlatform: z.boolean(),
});

export type DriverOwner = z.infer<typeof driverOwnerSchema>;

export const DRIVER_COUNTRY_REQUIRED_MESSAGE = "Elegí el país donde trabaja el motorista.";

// Volá! opera en varios países y no tiene uno propio: a sus motoristas se les elige el país donde trabajan.
export function findDriverCountryError(
  owner: DriverOwner,
  countryId: number | undefined,
): string | null {
  if (!owner.isPlatform) return null;
  if (countryId === undefined) return DRIVER_COUNTRY_REQUIRED_MESSAGE;
  return null;
}

export const driverSummarySchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  phoneNumber: z.string(),
  owner: driverOwnerSchema,
  countryId: z.number(),
  merchants: z.array(driverMerchantSchema),
  isAvailable: z.boolean(),
  createdAt: z.string(),
});

export type DriverSummary = z.infer<typeof driverSummarySchema>;

export const DriverAvailability = {
  Available: "available",
  Unavailable: "unavailable",
} as const;

export type DriverAvailability = (typeof DriverAvailability)[keyof typeof DriverAvailability];

export const DRIVER_AVAILABILITY_LABEL: Record<DriverAvailability, string> = {
  [DriverAvailability.Available]: "Disponibles",
  [DriverAvailability.Unavailable]: "No disponibles",
};

export const driverListQuerySchema = paginationQuerySchema.extend({
  // Nombre, email o teléfono.
  search: searchFilterSchema,
  ownerId: idFilterSchema,
  availability: enumFilterSchema(DriverAvailability),
});

export type DriverListQuery = z.infer<typeof driverListQuerySchema>;

export interface MerchantServingDriver {
  owner: DriverOwner;
  // Puede faltar mientras se crea un motorista de Volá! y todavía no se eligió su país.
  countryId: number | undefined;
}

// Un motorista de un cliente solo atiende comercios de ese cliente; uno de Volá!, los de cualquier cliente de su país.
export function canDriverServeMerchant(
  driver: MerchantServingDriver,
  merchant: DriverMerchant,
): boolean {
  if (!driver.owner.isPlatform) return merchant.organizationId === driver.owner.id;
  if (driver.countryId === undefined) return false;
  return merchant.countryId === driver.countryId;
}

export const driverAvailabilityFormSchema = z.object({
  isAvailable: z.boolean(),
});

export type DriverAvailabilityForm = z.infer<typeof driverAvailabilityFormSchema>;

export const driverProfileSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  phoneNumber: z.string(),
  isAvailable: z.boolean(),
});

export type DriverProfile = z.infer<typeof driverProfileSchema>;

export const driverLocationFormSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracyMeters: z.number().nonnegative(),
  recordedAt: z.iso.datetime(),
});

export type DriverLocationForm = z.infer<typeof driverLocationFormSchema>;

// Un motorista en el mapa de seguimiento del panel, con la orden que lleva en este momento.
export const driverMapLocationSchema = z.object({
  driverId: z.number(),
  name: z.string(),
  ownerName: z.string(),
  isPlatformDriver: z.boolean(),
  isAvailable: z.boolean(),
  latitude: z.number(),
  longitude: z.number(),
  recordedAt: z.string(),
  currentOrder: z
    .object({
      id: z.number(),
      status: orderStatusSchema,
      merchantName: z.string(),
    })
    .nullable(),
});

export type DriverMapLocation = z.infer<typeof driverMapLocationSchema>;

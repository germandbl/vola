import { z } from "zod";

const MAX_SEARCH_LENGTH = 100;

// Centroamérica (salvo Panamá) usa UTC-6 todo el año, sin horario de verano.
export const REGION_UTC_OFFSET_HOURS = -6;
export const REGION_TIME_ZONE = "America/Tegucigalpa";

// Un día como "2026-11-15".
export const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// Los filtros llegan en la URL: uno vacío o inválido se ignora y la lista se muestra sin él, en vez de fallar.
export const searchFilterSchema = z
  .string()
  .trim()
  .max(MAX_SEARCH_LENGTH)
  .transform((text) => text || undefined)
  .optional()
  .catch(undefined);

export const idFilterSchema = z.coerce.number().int().positive().optional().catch(undefined);

export const dateFilterSchema = z.string().regex(DATE_PATTERN).optional().catch(undefined);

export function enumFilterSchema<const T extends Record<string, string>>(values: T) {
  return z.enum(values).optional().catch(undefined);
}

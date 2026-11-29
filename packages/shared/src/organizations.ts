import { z } from 'zod';
import { idFilterSchema, searchFilterSchema } from './list-filters.js';
import { paginationQuerySchema } from './pagination.js';

export const OrganizationType = {
  Merchant: 'merchant',
  Platform: 'platform',
} as const;

export type OrganizationType =
  (typeof OrganizationType)[keyof typeof OrganizationType];

export const organizationTypeSchema = z.enum(OrganizationType);

export const organizationFormSchema = z.object({
  name: z.string().trim().min(1, 'Escribí el nombre de la organización.'),
  countryId: z.coerce
    .number({ error: 'Elegí un país.' })
    .int('Elegí un país.')
    .positive('Elegí un país.'),
});

export type OrganizationForm = z.infer<typeof organizationFormSchema>;

export const organizationListQuerySchema = paginationQuerySchema.extend({
  // Nombre de la organización.
  search: searchFilterSchema,
  countryId: idFilterSchema,
});

export type OrganizationListQuery = z.infer<typeof organizationListQuerySchema>;

export const organizationSchema = z.object({
  id: z.number(),
  name: z.string(),
  type: organizationTypeSchema,
  countryId: z.number().nullable(),
  countryName: z.string().nullable(),
  countryCode: z.string().nullable(),
  countryCurrency: z.string().nullable(),
  createdAt: z.string(),
});

export type Organization = z.infer<typeof organizationSchema>;

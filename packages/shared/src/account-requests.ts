import { z } from "zod";
import { enumFilterSchema, searchFilterSchema } from "./list-filters.js";
import { paginationQuerySchema } from "./pagination.js";
import { MIN_PASSWORD_LENGTH, phoneNumberSchema } from "./users.js";

export const AccountRequestType = {
  Merchant: "merchant",
  Driver: "driver",
} as const;

export type AccountRequestType = (typeof AccountRequestType)[keyof typeof AccountRequestType];

export const accountRequestTypeSchema = z.enum(AccountRequestType);

export const ACCOUNT_REQUEST_TYPE_LABEL: Record<AccountRequestType, string> = {
  [AccountRequestType.Merchant]: "Comercio",
  [AccountRequestType.Driver]: "Motorista",
};

export const AccountRequestStatus = {
  Pending: "pending",
  Approved: "approved",
  Rejected: "rejected",
} as const;

export type AccountRequestStatus = (typeof AccountRequestStatus)[keyof typeof AccountRequestStatus];

export const accountRequestStatusSchema = z.enum(AccountRequestStatus);

export const ACCOUNT_REQUEST_STATUS_LABEL: Record<AccountRequestStatus, string> = {
  [AccountRequestStatus.Pending]: "En revisión",
  [AccountRequestStatus.Approved]: "Aprobada",
  [AccountRequestStatus.Rejected]: "Rechazada",
};

export const DriverDocumentKind = {
  IdentityDocument: "identity_document",
  DriverLicense: "driver_license",
} as const;

export type DriverDocumentKind = (typeof DriverDocumentKind)[keyof typeof DriverDocumentKind];

export const driverDocumentKindSchema = z.enum(DriverDocumentKind);

export const DRIVER_DOCUMENT_LABEL: Record<DriverDocumentKind, string> = {
  [DriverDocumentKind.IdentityDocument]: "Documento de identidad",
  [DriverDocumentKind.DriverLicense]: "Licencia de conducir",
};

export const REQUIRED_DRIVER_DOCUMENTS: DriverDocumentKind[] = Object.values(DriverDocumentKind);

const BYTES_PER_MEGABYTE = 1024 * 1024;
export const MAX_DOCUMENT_SIZE_MEGABYTES = 2;
// La web corre en Vercel, que no acepta pedidos de más de 4.5 MB: dos documentos de 2 MB caben con el resto del formulario.
export const MAX_DOCUMENT_SIZE_BYTES = MAX_DOCUMENT_SIZE_MEGABYTES * BYTES_PER_MEGABYTE;
export const ALLOWED_DOCUMENT_CONTENT_TYPES = ["application/pdf", "image/jpeg", "image/png"];

export interface DocumentFile {
  sizeBytes: number;
  contentType: string;
}

// Devuelve el mensaje para mostrar debajo del campo, o null si el documento sirve.
export function findDocumentError(file: DocumentFile | null): string | null {
  if (!file || file.sizeBytes === 0) return "Subí este documento.";
  if (!ALLOWED_DOCUMENT_CONTENT_TYPES.includes(file.contentType)) {
    return "Subí una foto JPG o PNG, o un PDF.";
  }
  if (file.sizeBytes > MAX_DOCUMENT_SIZE_BYTES) {
    return `El archivo pesa más de ${MAX_DOCUMENT_SIZE_MEGABYTES} MB. Subí una foto más liviana.`;
  }
  return null;
}

// Sin 0, O, 1, I ni L: se confunden al leerlos o dictarlos.
export const REQUEST_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const REQUEST_CODE_LENGTH = 8;
const REQUEST_CODE_GROUP_LENGTH = 4;
const REQUEST_CODE_PATTERN = new RegExp(`^[${REQUEST_CODE_ALPHABET}]{${REQUEST_CODE_LENGTH}}$`);

// Acepta el código como lo escriba la persona: con guion, espacios o en minúsculas.
export function normalizeRequestCode(input: string): string {
  return input.replace(/[\s-]/g, "").toUpperCase();
}

export function formatRequestCode(code: string): string {
  return `${code.slice(0, REQUEST_CODE_GROUP_LENGTH)}-${code.slice(REQUEST_CODE_GROUP_LENGTH)}`;
}

export const requestCodeSchema = z
  .string()
  .transform(normalizeRequestCode)
  .pipe(z.string().regex(REQUEST_CODE_PATTERN, "Revisá el código. Tiene 8 letras y números, como K7M2-P9QX."));

export const requestCodeFormSchema = z.object({ code: requestCodeSchema });

const applicantFields = {
  name: z.string().trim().min(1, "Escribí tu nombre completo."),
  email: z.email("Escribí un email válido.").toLowerCase(),
  phoneNumber: phoneNumberSchema,
  countryId: z.coerce.number({ error: "Elegí tu país." }).int("Elegí tu país.").positive("Elegí tu país."),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `La contraseña necesita al menos ${MIN_PASSWORD_LENGTH} caracteres.`),
};

export const driverAccountRequestFormSchema = z.object(applicantFields);

export type DriverAccountRequestForm = z.infer<typeof driverAccountRequestFormSchema>;

export const merchantAccountRequestFormSchema = z.object({
  ...applicantFields,
  businessName: z.string().trim().min(1, "Escribí el nombre de tu comercio."),
});

export type MerchantAccountRequestForm = z.infer<typeof merchantAccountRequestFormSchema>;

const MAX_REJECTION_REASON_LENGTH = 300;

export const accountRequestRejectionFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Escribí el motivo del rechazo.")
    .max(MAX_REJECTION_REASON_LENGTH, `El motivo no puede pasar de ${MAX_REJECTION_REASON_LENGTH} caracteres.`),
});

export type AccountRequestRejectionForm = z.infer<typeof accountRequestRejectionFormSchema>;

export const submittedAccountRequestSchema = z.object({ code: z.string() });

export type SubmittedAccountRequest = z.infer<typeof submittedAccountRequestSchema>;

// Lo que ve cualquiera con el código: sin email, teléfono ni documentos.
export const publicAccountRequestStatusSchema = z.object({
  code: z.string(),
  type: accountRequestTypeSchema,
  status: accountRequestStatusSchema,
  firstName: z.string(),
  submittedAt: z.string(),
  reviewedAt: z.string().nullable(),
  rejectionReason: z.string().nullable(),
});

export type PublicAccountRequestStatus = z.infer<typeof publicAccountRequestStatusSchema>;

export const accountRequestListQuerySchema = paginationQuerySchema.extend({
  status: accountRequestStatusSchema.default(AccountRequestStatus.Pending),
  type: enumFilterSchema(AccountRequestType),
  // Nombre, email, negocio o código de la solicitud.
  search: searchFilterSchema,
});

export type AccountRequestListQuery = z.infer<typeof accountRequestListQuerySchema>;

export const accountRequestSummarySchema = z.object({
  id: z.number(),
  type: accountRequestTypeSchema,
  status: accountRequestStatusSchema,
  name: z.string(),
  email: z.string(),
  businessName: z.string().nullable(),
  countryName: z.string(),
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
});

export type AccountRequestSummary = z.infer<typeof accountRequestSummarySchema>;

export const accountRequestDocumentSchema = z.object({
  id: z.number(),
  kind: driverDocumentKindSchema,
  fileName: z.string(),
  contentType: z.string(),
  sizeBytes: z.number(),
});

export type AccountRequestDocument = z.infer<typeof accountRequestDocumentSchema>;

// Una URL firmada de S3 que vence a los pocos minutos.
export const documentDownloadSchema = z.object({ url: z.string() });

export type DocumentDownload = z.infer<typeof documentDownloadSchema>;

export const accountRequestDetailSchema = accountRequestSummarySchema.extend({
  code: z.string(),
  phoneNumber: z.string(),
  rejectionReason: z.string().nullable(),
  reviewedByName: z.string().nullable(),
  documents: z.array(accountRequestDocumentSchema),
});

export type AccountRequestDetail = z.infer<typeof accountRequestDetailSchema>;

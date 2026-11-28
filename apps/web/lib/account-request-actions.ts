"use server";

import {
  REQUIRED_DRIVER_DOCUMENTS,
  driverAccountRequestFormSchema,
  findDocumentError,
  merchantAccountRequestFormSchema,
  requestCodeFormSchema,
  submittedAccountRequestSchema,
} from "@vola/shared";
import { redirect } from "next/navigation";
import { z, type ZodType } from "zod";
import { getApiUrl } from "./api-url";
import { toFieldErrors, type FieldErrors, type FormState } from "./form-state";

const HTTP_BAD_REQUEST = 400;
const SUBMIT_FAILED_MESSAGE = "No pudimos enviar tu solicitud. Probá de nuevo en un momento.";

const apiValidationErrorSchema = z.object({
  issues: z.array(
    z.object({ path: z.array(z.union([z.string(), z.number()])), message: z.string() }),
  ),
});

// La contraseña no vuelve al formulario: si hay un error, se escribe otra vez.
function readTextValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) {
    if (typeof value !== "string" || key.startsWith("$") || key === "password") continue;
    values[key] = value;
  }
  return values;
}

function readFile(formData: FormData, name: string): File | null {
  const value = formData.get(name);
  if (!(value instanceof File) || value.size === 0) return null;
  return value;
}

function findFieldErrors(schema: ZodType, formData: FormData): FieldErrors {
  const result = schema.safeParse(Object.fromEntries(formData));
  if (result.success) return {};
  return toFieldErrors(result.error.issues);
}

function findDocumentErrors(formData: FormData): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const kind of REQUIRED_DRIVER_DOCUMENTS) {
    const file = readFile(formData, kind);
    const error = findDocumentError(file && { sizeBytes: file.size, contentType: file.type });
    if (error) fieldErrors[kind] = error;
  }
  return fieldErrors;
}

async function sendRequest(path: string, init: RequestInit): Promise<Response | null> {
  try {
    return await fetch(getApiUrl(path), init);
  } catch {
    return null;
  }
}

async function finishSubmission(response: Response | null, values: Record<string, string>): Promise<FormState> {
  if (!response) return { values, fieldErrors: {}, formError: SUBMIT_FAILED_MESSAGE };
  if (response.status === HTTP_BAD_REQUEST) {
    const body = apiValidationErrorSchema.safeParse(await response.json());
    if (body.success) return { values, fieldErrors: toFieldErrors(body.data.issues) };
  }
  if (!response.ok) return { values, fieldErrors: {}, formError: SUBMIT_FAILED_MESSAGE };

  const { code } = submittedAccountRequestSchema.parse(await response.json());
  redirect(`/estado-solicitud/${code}?enviada=1`);
}

export async function submitMerchantRequest(_previousState: FormState, formData: FormData): Promise<FormState> {
  const values = readTextValues(formData);
  const fieldErrors = findFieldErrors(merchantAccountRequestFormSchema, formData);
  if (Object.keys(fieldErrors).length > 0) return { values, fieldErrors };

  const response = await sendRequest("/account-requests/merchant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(formData)),
  });
  return finishSubmission(response, values);
}

export async function submitDriverRequest(_previousState: FormState, formData: FormData): Promise<FormState> {
  const values = readTextValues(formData);
  const fieldErrors = {
    ...findFieldErrors(driverAccountRequestFormSchema, formData),
    ...findDocumentErrors(formData),
  };
  if (Object.keys(fieldErrors).length > 0) return { values, fieldErrors };

  // Se reenvía como multipart, sin Content-Type: fetch arma el boundary.
  const response = await sendRequest("/account-requests/driver", { method: "POST", body: formData });
  return finishSubmission(response, values);
}

export async function lookUpRequestStatus(_previousState: FormState, formData: FormData): Promise<FormState> {
  const values = readTextValues(formData);
  const result = requestCodeFormSchema.safeParse({ code: values.code ?? "" });
  if (!result.success) return { values, fieldErrors: toFieldErrors(result.error.issues) };
  redirect(`/estado-solicitud/${result.data.code}`);
}

"use server";

import { accountRequestRejectionFormSchema, type AccountRequestRejectionForm } from "@vola/shared";
import { refresh } from "next/cache";
import { fetchWithSession } from "./api-fetch";

const HTTP_FORBIDDEN = 403;
const HTTP_CONFLICT = 409;

export interface ReviewResult {
  error?: string;
  isDone?: boolean;
}

function toReviewError(status: number): string {
  if (status === HTTP_FORBIDDEN) return "Solo el superadmin puede revisar solicitudes.";
  if (status === HTTP_CONFLICT) {
    return "No se pudo aprobar: la solicitud ya fue revisada o ya existe una cuenta con ese email.";
  }
  return "No pudimos guardar la revisión. Probá de nuevo en un momento.";
}

export async function approveAccountRequest(requestId: number): Promise<ReviewResult> {
  const response = await fetchWithSession(`/account-requests/${requestId}/approval`, { method: "POST" });
  if (!response.ok) return { error: toReviewError(response.status) };
  refresh();
  return { isDone: true };
}

export async function rejectAccountRequest(requestId: number, form: AccountRequestRejectionForm): Promise<ReviewResult> {
  const validation = accountRequestRejectionFormSchema.safeParse(form);
  if (!validation.success) return { error: validation.error.issues[0].message };

  const response = await fetchWithSession(`/account-requests/${requestId}/rejection`, {
    method: "POST",
    body: JSON.stringify(validation.data),
  });
  if (!response.ok) return { error: toReviewError(response.status) };
  refresh();
  return { isDone: true };
}

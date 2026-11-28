import "server-only";
import {
  publicAccountRequestStatusSchema,
  requestCodeSchema,
  type PublicAccountRequestStatus,
} from "@vola/shared";
import { getApiUrl } from "./api-url";

const HTTP_NOT_FOUND = 404;

// Sin sesión: quien pidió la cuenta todavía no tiene usuario; el código es lo único que identifica la solicitud.
// null cuando el código no tiene el formato o no hay ninguna solicitud con él.
export async function loadPublicRequestStatus(code: string): Promise<PublicAccountRequestStatus | null> {
  const parsedCode = requestCodeSchema.safeParse(code);
  if (!parsedCode.success) return null;

  const response = await fetch(getApiUrl(`/account-requests/status/${parsedCode.data}`), { cache: "no-store" });
  if (response.status === HTTP_NOT_FOUND) return null;
  if (!response.ok) {
    throw new Error(`GET /account-requests/status/${parsedCode.data} failed with status ${response.status}`);
  }
  return publicAccountRequestStatusSchema.parse(await response.json());
}

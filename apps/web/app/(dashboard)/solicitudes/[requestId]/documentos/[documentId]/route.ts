import { documentDownloadSchema } from "@vola/shared";
import type { NextRequest } from "next/server";
import { fetchWithSession } from "@/lib/api-fetch";

// La API revisa que sea superadmin y devuelve una URL firmada de S3; el navegador no tiene el token para pedirla directo.
export async function GET(
  _request: NextRequest,
  context: RouteContext<"/solicitudes/[requestId]/documentos/[documentId]">,
) {
  const { requestId, documentId } = await context.params;
  const response = await fetchWithSession(
    `/account-requests/${encodeURIComponent(requestId)}/documents/${encodeURIComponent(documentId)}`,
  );
  if (!response.ok) {
    return new Response("No encontramos este documento.", { status: response.status });
  }
  const { url } = documentDownloadSchema.parse(await response.json());
  return new Response(null, {
    status: 302,
    headers: { Location: url, "Cache-Control": "private, no-store" },
  });
}

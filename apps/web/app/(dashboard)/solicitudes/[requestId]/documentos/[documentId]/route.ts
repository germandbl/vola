import type { NextRequest } from "next/server";
import { fetchWithSession } from "@/lib/api-fetch";

// El documento se pide con la sesión del superadmin: la API no es pública y el navegador no tiene el token.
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
  return new Response(response.body, {
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition": response.headers.get("Content-Disposition") ?? "inline",
      "Cache-Control": "private, no-store",
    },
  });
}

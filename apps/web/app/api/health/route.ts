import { connection } from "next/server";
import { getApiUrl } from "@/lib/api-url";

// La plataforma pide respuesta en menos de 4 segundos: si la API tarda más, se reporta caída.
const API_TIMEOUT_MS = 3000;
const HTTP_SERVICE_UNAVAILABLE = 503;

type ApiHealth = "ok" | "error" | "unreachable";

async function checkApiHealth(): Promise<ApiHealth> {
  try {
    const response = await fetch(getApiUrl("/health"), {
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    return response.ok ? "ok" : "error";
  } catch {
    // Sin respuesta de la API: es justo lo que este endpoint tiene que reportar, no un error de la web.
    return "unreachable";
  }
}

// Una sola dirección para el monitor: si responde ok, están arriba la web, la API y la base de datos.
export async function GET() {
  await connection();
  const api = await checkApiHealth();
  const isHealthy = api === "ok";
  return Response.json(
    { status: isHealthy ? "ok" : "error", web: "ok", api, timestamp: new Date().toISOString() },
    { status: isHealthy ? 200 : HTTP_SERVICE_UNAVAILABLE },
  );
}

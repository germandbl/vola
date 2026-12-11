import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "./lib/session-cookie";

// Chequeo optimista: solo mira si hay cookie para no mostrar el panel a quien nunca inició sesión.
// La sesión de verdad la valida getCurrentUser contra la API.
export function proxy(request: NextRequest) {
  const hasSessionCookie = request.cookies.has(SESSION_COOKIE_NAME);
  if (hasSessionCookie) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

// Solo las rutas del panel. Todo lo demás (login, páginas públicas, robots.txt, manifest, íconos y
// direcciones que no existen) pasa sin sesión, así una dirección equivocada muestra la 404 y no el login.
export const config = {
  matcher: [
    "/",
    "/auditoria/:path*",
    "/facturas/:path*",
    "/liquidaciones/:path*",
    "/mapa/:path*",
    "/motoristas/:path*",
    "/ordenes/:path*",
    "/organizaciones/:path*",
    "/reportes/:path*",
    "/solicitudes/:path*",
  ],
};

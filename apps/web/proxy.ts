import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "./lib/session-cookie";

// Chequeo optimista: solo mira si hay cookie para no mostrar el panel a quien nunca inició sesión.
// La sesión de verdad la valida getCurrentUser contra la API.
export function proxy(request: NextRequest) {
  const hasSessionCookie = request.cookies.has(SESSION_COOKIE_NAME);
  if (hasSessionCookie) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

// Públicos: seguimiento lo abre el cliente desde su enlace, solicitar-cuenta y estado-solicitud quien todavía no tiene usuario,
// y privacidad y verificacion.txt cualquiera.
export const config = {
  matcher: ["/((?!login|seguimiento|solicitar-cuenta|estado-solicitud|privacidad|verificacion.txt|_next/static|_next/image|favicon.ico).*)"],
};

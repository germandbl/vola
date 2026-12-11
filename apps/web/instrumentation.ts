import * as Sentry from "@sentry/nextjs";

// Errores del servidor de Next (páginas, server actions y rutas). Sin DSN, Sentry queda apagado.
export function register() {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? "development",
  });
}

export const onRequestError = Sentry.captureRequestError;

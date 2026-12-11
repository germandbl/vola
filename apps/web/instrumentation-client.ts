import * as Sentry from "@sentry/nextjs";

// Errores en el navegador de quien usa el panel. Sin DSN, Sentry queda apagado.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? "development",
});

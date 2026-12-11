import * as Sentry from "@sentry/nextjs";

const PRODUCTION_TRACES_SAMPLE_RATE = 0.1;
const LOCAL_TRACES_SAMPLE_RATE = 1;

// Errores y tiempos del servidor de Next (páginas, server actions y rutas). Sin DSN, Sentry queda apagado.
export function register() {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? "development",
    tracesSampleRate:
      process.env.NODE_ENV === "production" ? PRODUCTION_TRACES_SAMPLE_RATE : LOCAL_TRACES_SAMPLE_RATE,
    // Los formularios y las consultas traen nombres, teléfonos y direcciones de clientes.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
  });
}

export const onRequestError = Sentry.captureRequestError;

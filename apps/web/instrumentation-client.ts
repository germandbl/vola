import * as Sentry from "@sentry/nextjs";

const PRODUCTION_TRACES_SAMPLE_RATE = 0.1;
const LOCAL_TRACES_SAMPLE_RATE = 1;

// Errores y tiempos en el navegador de quien usa el panel. Sin DSN, Sentry queda apagado.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? "development",
  tracesSampleRate:
    process.env.NODE_ENV === "production" ? PRODUCTION_TRACES_SAMPLE_RATE : LOCAL_TRACES_SAMPLE_RATE,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpBodies: [],
    urlQueryParams: false,
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

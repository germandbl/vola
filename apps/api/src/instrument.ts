import { existsSync } from 'node:fs';
import * as Sentry from '@sentry/nestjs';

// Se carga antes que todo lo demás: Sentry tiene que iniciar antes que Nest para ver sus errores,
// y necesita SENTRY_DSN del .env.
if (existsSync('.env')) {
  process.loadEnvFile();
}

const isProduction = process.env.NODE_ENV === 'production';
const PRODUCTION_TRACES_SAMPLE_RATE = 0.1;
const LOCAL_TRACES_SAMPLE_RATE = 1;

// Sin SENTRY_DSN (en local y en las pruebas) Sentry queda apagado y no manda nada.
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.SENTRY_ENVIRONMENT ?? 'development',
  // Railway pone el commit del deploy: cada error queda ligado a la versión que lo causó.
  release: process.env.RAILWAY_GIT_COMMIT_SHA,
  tracesSampleRate: isProduction
    ? PRODUCTION_TRACES_SAMPLE_RATE
    : LOCAL_TRACES_SAMPLE_RATE,
  // Los cuerpos, las consultas y las variables traen nombres, teléfonos y direcciones de clientes.
  // Del usuario solo va el id, que pone AuthGuard.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
  },
});

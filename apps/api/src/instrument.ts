import { existsSync } from 'node:fs';
import * as Sentry from '@sentry/nestjs';

// Se carga antes que todo lo demás: Sentry tiene que iniciar antes que Nest para ver sus errores,
// y necesita SENTRY_DSN del .env.
if (existsSync('.env')) {
  process.loadEnvFile();
}

// Sin SENTRY_DSN (en local y en las pruebas) Sentry queda apagado y no manda nada.
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.SENTRY_ENVIRONMENT ?? 'development',
  // La sesión y las cookies dan acceso a la cuenta: nunca salen hacia Sentry.
  beforeSend(event) {
    if (event.request?.headers) {
      delete event.request.headers.authorization;
      delete event.request.headers.cookie;
    }
    return event;
  },
});

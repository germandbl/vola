import { Logger } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../auth/authenticated-request.js';

const logger = new Logger('HTTP');
const HTTP_SERVER_ERROR = 500;
const HTTP_CLIENT_ERROR = 400;

// Solo ids: el nombre, el email y el teléfono son datos personales y no van a los logs.
function describeUser(request: AuthenticatedRequest): string {
  if (!request.user) return 'anonymous';
  return `user=${request.user.id} organization=${request.user.organizationId}`;
}

// Una línea por request en los logs de Railway: sirve para ver errores, respuestas lentas y quién las hizo.
// Sin query string ni cuerpo, porque pueden traer nombres, teléfonos o contraseñas.
export function logRequest(
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction,
): void {
  const startedAt = performance.now();
  response.on('finish', () => {
    const durationMs = Math.round(performance.now() - startedAt);
    const line = `${request.method} ${request.path} ${response.statusCode} ${durationMs}ms ${describeUser(request)}`;
    // Los mismos datos van como atributos a Sentry Logs, para filtrar por ruta, estado o usuario.
    const attributes = {
      method: request.method,
      path: request.path,
      statusCode: response.statusCode,
      durationMs,
      userId: request.user?.id,
      organizationId: request.user?.organizationId,
    };
    if (response.statusCode >= HTTP_SERVER_ERROR) {
      logger.error(line);
      Sentry.logger.error(line, attributes);
      return;
    }
    if (response.statusCode >= HTTP_CLIENT_ERROR) {
      logger.warn(line);
      Sentry.logger.warn(line, attributes);
      return;
    }
    logger.log(line);
    Sentry.logger.info(line, attributes);
  });
  next();
}

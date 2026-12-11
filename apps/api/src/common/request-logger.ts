import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');
const HTTP_SERVER_ERROR = 500;
const HTTP_CLIENT_ERROR = 400;

// Una línea por request en los logs de Railway: sirve para ver errores y respuestas lentas.
// Sin query string ni cuerpo, porque pueden traer nombres, teléfonos o contraseñas.
export function logRequest(request: Request, response: Response, next: NextFunction): void {
  const startedAt = performance.now();
  response.on('finish', () => {
    const durationMs = Math.round(performance.now() - startedAt);
    const line = `${request.method} ${request.path} ${response.statusCode} ${durationMs}ms`;
    if (response.statusCode >= HTTP_SERVER_ERROR) {
      logger.error(line);
      return;
    }
    if (response.statusCode >= HTTP_CLIENT_ERROR) {
      logger.warn(line);
      return;
    }
    logger.log(line);
  });
  next();
}

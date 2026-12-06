import {
  HttpException,
  HttpStatus,
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import {
  AuditAction,
  auditActionSchema,
  loginResponseSchema,
  type AuditSnapshot,
  type AuthUser,
} from '@vola/shared';
import type { Request, Response } from 'express';
import { catchError, from, mergeMap, type Observable } from 'rxjs';
import { AuditLogsService } from './audit-logs.service.js';
import { AUDIT_SUBJECTS, findSubjectId } from './snapshots/audit-subjects.js';

interface AuditedRequest extends Request {
  user?: AuthUser;
}

// Express guarda en request.route la ruta tal como se declaró en el controller, con :orderId y no con el número.
function findAuditAction(request: Request): AuditAction | undefined {
  const routePath: unknown = request.route?.path;
  if (typeof routePath !== 'string') return undefined;
  const result = auditActionSchema.safeParse(`${request.method} ${routePath}`);
  if (!result.success) return undefined;
  return result.data;
}

function findStatusCode(error: unknown): number {
  if (error instanceof HttpException) return error.getStatus();
  return HttpStatus.INTERNAL_SERVER_ERROR;
}

// Las rutas auditadas solo tienen parámetros simples como :orderId; un comodín traería una lista.
function readRouteParams(request: Request): Record<string, string> {
  const routeParams: Record<string, string> = {};
  for (const [name, value] of Object.entries(request.params)) {
    if (typeof value === 'string') routeParams[name] = value;
  }
  return routeParams;
}

function readLoginEmail(request: Request): Record<string, string> {
  const body: unknown = request.body;
  if (typeof body !== 'object' || body === null) return {};
  if (!('email' in body) || typeof body.email !== 'string') return {};
  return { email: body.email };
}

// Antes de iniciar sesión no hay usuario en la request; si el login salió bien, viene en la respuesta.
function findActingUser(
  request: AuditedRequest,
  responseBody: unknown,
): AuthUser | undefined {
  if (request.user) return request.user;
  const login = loginResponseSchema.safeParse(responseBody);
  if (!login.success) return undefined;
  return login.data.user;
}

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuditedRequest>();
    const action = findAuditAction(request);
    if (!action) return next.handle();

    return from(this.loadSnapshot(action, readRouteParams(request))).pipe(
      mergeMap((before) =>
        next.handle().pipe(
          mergeMap((responseBody: unknown) =>
            from(
              this.recordSuccess({
                request,
                action,
                statusCode: http.getResponse<Response>().statusCode,
                before,
                responseBody,
              }).then(() => responseBody),
            ),
          ),
          // Si la acción falló no cambió nada, así que no se guarda antes ni después.
          catchError((error: unknown) =>
            from(
              this.recordEntry({
                request,
                action,
                statusCode: findStatusCode(error),
                user: request.user,
                snapshots: { before: null, after: null },
              }).then(() => {
                throw error;
              }),
            ),
          ),
        ),
      ),
    );
  }

  private async recordSuccess({
    request,
    action,
    statusCode,
    before,
    responseBody,
  }: {
    request: AuditedRequest;
    action: AuditAction;
    statusCode: number;
    before: AuditSnapshot | null;
    responseBody: unknown;
  }): Promise<void> {
    const routeParams = readRouteParams(request);
    const after = await this.loadSnapshot(action, routeParams, responseBody);
    await this.recordEntry({
      request,
      action,
      statusCode,
      user: findActingUser(request, responseBody),
      snapshots: { before, after },
    });
  }

  private async loadSnapshot(
    action: AuditAction,
    routeParams: Record<string, string>,
    responseBody?: unknown,
  ): Promise<AuditSnapshot | null> {
    const subject = AUDIT_SUBJECTS[action];
    if (!subject) return null;
    const subjectId = findSubjectId(subject, routeParams, responseBody);
    if (subjectId === null) return null;
    return this.auditLogsService.loadSnapshot(subject, subjectId);
  }

  private recordEntry({
    request,
    action,
    statusCode,
    user,
    snapshots,
  }: {
    request: AuditedRequest;
    action: AuditAction;
    statusCode: number;
    user: AuthUser | undefined;
    snapshots: { before: AuditSnapshot | null; after: AuditSnapshot | null };
  }): Promise<void> {
    const loginDetails =
      action === AuditAction.Login ? readLoginEmail(request) : {};
    return this.auditLogsService.record({
      action,
      statusCode,
      userId: user?.id ?? null,
      organizationId: user?.organizationId ?? null,
      details: { ...readRouteParams(request), ...loginDetails },
      ...snapshots,
    });
  }
}

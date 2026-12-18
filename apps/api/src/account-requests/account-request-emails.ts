import { AccountRequestType } from '@vola/shared';
import type { Email } from '../emails/email.service.js';

interface ReviewedRequest {
  type: AccountRequestType;
  name: string;
  email: string;
}

function readWebUrl(): string {
  const webUrl = process.env.WEB_URL;
  if (!webUrl) {
    throw new Error('WEB_URL is not defined. Add it to apps/api/.env');
  }
  return webUrl;
}

function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0];
}

function describeWhereToLogIn(type: AccountRequestType): string {
  if (type === AccountRequestType.Driver) {
    return 'Entrá a la app de motoristas de Volá! con tu correo y la contraseña que elegiste.';
  }
  return `Entrá al panel con tu correo y la contraseña que elegiste: ${readWebUrl()}/login`;
}

export function createApprovalEmail(request: ReviewedRequest): Email {
  return {
    to: request.email,
    subject: 'Tu cuenta de Volá! ya está lista',
    text: [
      `Hola, ${getFirstName(request.name)}:`,
      'Aprobamos tu solicitud y ya sos parte de Volá!',
      describeWhereToLogIn(request.type),
    ].join('\n\n'),
  };
}

export function createRejectionEmail(
  request: ReviewedRequest,
  reason: string,
): Email {
  return {
    to: request.email,
    subject: 'Revisamos tu solicitud de cuenta en Volá!',
    text: [
      `Hola, ${getFirstName(request.name)}:`,
      'Esta vez no pudimos aprobar tu solicitud.',
      `Motivo: ${reason}`,
      `Corregí lo que te indicamos y volvé a pedir tu cuenta en ${readWebUrl()}/solicitar-cuenta`,
    ].join('\n\n'),
  };
}

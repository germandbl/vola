import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const MILLISECONDS_PER_MINUTE = 60 * 1000;

interface FailedLogins {
  count: number;
  firstFailedAt: number;
}

// Se cuenta por email y no por IP: la web llama a la API desde los servidores de Vercel y todas las IP serían la misma.
// Vive en memoria porque la API corre en una sola instancia; si se reinicia, el contador vuelve a cero.
@Injectable()
export class LoginAttemptsService {
  private readonly failedLoginsByEmail = new Map<string, FailedLogins>();

  assertCanTryLogin(email: string, now = Date.now()): void {
    const failedLogins = this.findActiveFailedLogins(email, now);
    if (!failedLogins) return;
    if (failedLogins.count < MAX_FAILED_LOGINS) return;
    throw new HttpException(
      `Too many failed logins for ${email}; try again in ${LOCK_MINUTES} minutes`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  recordFailedLogin(email: string, now = Date.now()): void {
    const failedLogins = this.findActiveFailedLogins(email, now);
    if (!failedLogins) {
      this.failedLoginsByEmail.set(email, { count: 1, firstFailedAt: now });
      return;
    }
    failedLogins.count++;
  }

  clearFailedLogins(email: string): void {
    this.failedLoginsByEmail.delete(email);
  }

  private findActiveFailedLogins(
    email: string,
    now: number,
  ): FailedLogins | undefined {
    const failedLogins = this.failedLoginsByEmail.get(email);
    if (!failedLogins) return undefined;
    const lockEndsAt =
      failedLogins.firstFailedAt + LOCK_MINUTES * MILLISECONDS_PER_MINUTE;
    if (now < lockEndsAt) return failedLogins;
    this.failedLoginsByEmail.delete(email);
    return undefined;
  }
}

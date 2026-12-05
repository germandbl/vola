import { HttpStatus } from '@nestjs/common';
import { LoginAttemptsService } from './login-attempts.service.js';

const EMAIL = 'tere@baleadas.hn';
const START = Date.parse('2026-12-05T10:00:00Z');
const SIXTEEN_MINUTES = 16 * 60 * 1000;

function failFiveTimes(loginAttempts: LoginAttemptsService): void {
  for (let attempt = 0; attempt < 5; attempt++) {
    loginAttempts.recordFailedLogin(EMAIL, START);
  }
}

describe('LoginAttemptsService', () => {
  it('lets a user try again after four failed logins', () => {
    const loginAttempts = new LoginAttemptsService();
    for (let attempt = 0; attempt < 4; attempt++) {
      loginAttempts.recordFailedLogin(EMAIL, START);
    }
    expect(() => loginAttempts.assertCanTryLogin(EMAIL, START)).not.toThrow();
  });

  it('blocks the email after five failed logins', () => {
    const loginAttempts = new LoginAttemptsService();
    failFiveTimes(loginAttempts);
    expect(() => loginAttempts.assertCanTryLogin(EMAIL, START)).toThrow(
      expect.objectContaining({ status: HttpStatus.TOO_MANY_REQUESTS }),
    );
  });

  it('unblocks the email after fifteen minutes', () => {
    const loginAttempts = new LoginAttemptsService();
    failFiveTimes(loginAttempts);
    expect(() =>
      loginAttempts.assertCanTryLogin(EMAIL, START + SIXTEEN_MINUTES),
    ).not.toThrow();
  });

  it('forgets the failed logins after a successful one', () => {
    const loginAttempts = new LoginAttemptsService();
    failFiveTimes(loginAttempts);
    loginAttempts.clearFailedLogins(EMAIL);
    expect(() => loginAttempts.assertCanTryLogin(EMAIL, START)).not.toThrow();
  });
});

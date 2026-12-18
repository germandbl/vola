import type { Email } from '../../src/emails/email.service.js';

// Reemplaza a Resend en las pruebas: nadie recibe correos de prueba.
export class FakeEmailService {
  readonly sentEmails: Email[] = [];
  private shouldFailNextSend = false;

  failNextSend(): void {
    this.shouldFailNextSend = true;
  }

  send(email: Email): Promise<void> {
    if (this.shouldFailNextSend) {
      this.shouldFailNextSend = false;
      return Promise.reject(new Error('Fake Resend is down'));
    }
    this.sentEmails.push(email);
    return Promise.resolve();
  }

  findSentTo(address: string): Email[] {
    return this.sentEmails.filter((email) => email.to === address);
  }
}

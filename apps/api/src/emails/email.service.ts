import { BadGatewayException, Injectable, Logger } from '@nestjs/common';

const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

export interface Email {
  to: string;
  subject: string;
  text: string;
}

function readRequiredVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not defined. Add it to apps/api/.env`);
  }
  return value;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async send(email: Email): Promise<void> {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${readRequiredVariable('RESEND_API_KEY')}`,
      },
      body: JSON.stringify({
        from: readRequiredVariable('EMAIL_FROM'),
        to: email.to,
        subject: email.subject,
        text: email.text,
      }),
    });
    if (!response.ok) {
      // Nest no registra las excepciones HTTP; sin este log no se ve por qué Resend rechazó el correo.
      const message = `Resend answered ${response.status} for "${email.subject}": ${await response.text()}`;
      this.logger.error(message);
      throw new BadGatewayException(message);
    }
  }
}

import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  constructor(private readonly config: ConfigService) {}

  async sendVerification(to: string, displayName: string, token: string) {
    const url = this.actionUrl('/verify-email', token);
    await this.send(to, 'Verify your Ofoq Connect email', `Hello ${displayName}, verify your email using this link: ${url}\nThis link expires in 24 hours.`);
  }

  async sendPasswordReset(to: string, displayName: string, token: string) {
    const url = this.actionUrl('/reset-password', token);
    await this.send(to, 'Reset your Ofoq Connect password', `Hello ${displayName}, reset your password using this link: ${url}\nThis link expires in 30 minutes. If you did not request this, ignore this email.`);
  }

  private actionUrl(path: string, token: string) {
    const base = this.config.getOrThrow<string>('FRONTEND_URL').replace(/\/$/, '');
    return `${base}${path}?token=${encodeURIComponent(token)}`;
  }

  private async send(to: string, subject: string, text: string) {
    const host = this.config.get<string>('SMTP_HOST');
    const port = Number(this.config.get<string>('SMTP_PORT') ?? 587);
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');
    const from = this.config.get<string>('MAIL_FROM');
    if (!host || !user || !pass || !from) {
      throw new ServiceUnavailableException('Email delivery is not configured. Configure SMTP_HOST, SMTP_USER, SMTP_PASS and MAIL_FROM.');
    }
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    await transport.sendMail({ from, to, subject, text });
  }
}

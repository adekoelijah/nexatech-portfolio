import type { ReactElement } from 'react';
import { render } from 'react-email';
import { Resend } from 'resend';

import { env, isProduction } from '../config/env.js';
import { logger } from '../config/logger.js';
import { notConfigured } from './errors.js';

export interface Mail {
  to: string;
  subject: string;
  body: ReactElement;
  /** The link the email asks the reader to open; printed in development without Resend. */
  actionUrl: string;
}

export type MailTransport = (mail: Mail) => Promise<void>;

function createResendTransport(apiKey: string): MailTransport {
  const resend = new Resend(apiKey);
  return async ({ to, subject, body }) => {
    const [html, text] = await Promise.all([render(body), render(body, { plainText: true })]);
    const { error } = await resend.emails.send({
      from: env.EMAIL_FROM,
      to,
      subject,
      html,
      text,
    });
    if (error) throw new Error(`Resend rejected the email: ${error.message}`);
  };
}

const consoleTransport: MailTransport = async ({ to, subject, actionUrl }) => {
  if (isProduction) throw notConfigured('Email');
  logger.info(`Email not sent (no RESEND_API_KEY). To: ${to} | ${subject} | ${actionUrl}`);
};

let transport: MailTransport = env.RESEND_API_KEY
  ? createResendTransport(env.RESEND_API_KEY)
  : consoleTransport;

/** Lets tests capture outgoing mail. */
export function setMailTransport(next: MailTransport): void {
  transport = next;
}

export function sendMail(mail: Mail): Promise<void> {
  return transport(mail);
}

/** For flows whose response must not depend on whether an email could be delivered. */
export async function trySendMail(mail: Mail): Promise<void> {
  try {
    await sendMail(mail);
  } catch (error) {
    logger.error({ err: error, subject: mail.subject }, 'Email failed to send');
  }
}

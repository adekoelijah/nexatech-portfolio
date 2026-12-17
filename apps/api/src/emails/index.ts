import { createElement } from 'react';

import type { Mail } from '../lib/mailer.js';
import { ActionEmail, type ActionEmailProps } from './ActionEmail.js';

function actionMail(to: string, subject: string, props: ActionEmailProps): Mail {
  return { to, subject, actionUrl: props.actionUrl, body: createElement(ActionEmail, props) };
}

/** Single line, so a visitor's text can never add email headers. */
const oneLine = (text: string, max: number) => text.replace(/\s+/g, ' ').trim().slice(0, max);

export function contactMessageMail(
  to: string,
  message: { kind: string; name: string; email: string; budget: string; message: string },
): Mail {
  return actionMail(to, `New enquiry (${message.kind}) from ${oneLine(message.name, 60)}`, {
    heading: `${message.kind} enquiry`,
    message: `${message.message}\n\nFrom: ${oneLine(message.name, 80)} <${message.email}>\nBudget: ${message.budget}`,
    actionLabel: `Reply to ${oneLine(message.name, 40)}`,
    actionUrl: `mailto:${message.email}`,
    footnote: 'Sent from the contact form. The message is also saved in the database.',
  });
}

export function verifyEmailMail(to: string, name: string, actionUrl: string): Mail {
  return actionMail(to, 'Welcome to NexaTech: verify your email', {
    heading: `Welcome, ${name}`,
    message: 'Confirm your email address so you can enrol in courses.',
    actionLabel: 'Verify my email',
    actionUrl,
    footnote: 'This link works once and expires in 24 hours.',
  });
}

export function magicLinkMail(to: string, actionUrl: string): Mail {
  return actionMail(to, 'Your NexaTech sign-in link', {
    heading: 'Sign in to NexaTech',
    message: 'Use this button to sign in. No password needed.',
    actionLabel: 'Sign in',
    actionUrl,
    footnote: 'This link works once and expires in 30 minutes. Ignore it if you did not ask.',
  });
}

export function resetPasswordMail(to: string, actionUrl: string): Mail {
  return actionMail(to, 'Reset your NexaTech password', {
    heading: 'Choose a new password',
    message: 'Use this button to set a new password for your account.',
    actionLabel: 'Reset password',
    actionUrl,
    footnote: 'This link works once and expires in 30 minutes. Ignore it if you did not ask.',
  });
}

export function teachApplicationMails(input: {
  applicantEmail: string;
  applicantName: string;
  adminEmail?: string;
  webOrigin: string;
  headline: string;
  topics: readonly string[];
}): Mail[] {
  const mails: Mail[] = [
    actionMail(input.applicantEmail, 'We got your application to teach on NexaTech', {
      heading: `Thanks, ${oneLine(input.applicantName, 60)}`,
      message:
        'Your application is in. We read every one and reply within 5 working days. If it is a fit, we will book a short call and set up your instructor account.',
      actionLabel: 'Browse courses',
      actionUrl: `${input.webOrigin}/courses`,
      footnote: 'You can reply to this email if you want to add anything.',
    }),
  ];
  if (input.adminEmail) {
    mails.push(
      actionMail(
        input.adminEmail,
        `New instructor application from ${oneLine(input.applicantName, 60)}`,
        {
          heading: 'New instructor application',
          message: `${oneLine(input.headline, 120)}\n\nTopics: ${input.topics.join(', ')}\nFrom: ${oneLine(input.applicantName, 80)} <${input.applicantEmail}>`,
          actionLabel: `Reply to ${oneLine(input.applicantName, 40)}`,
          actionUrl: `mailto:${input.applicantEmail}`,
          footnote: 'The full application is saved in the database.',
        },
      ),
    );
  }
  return mails;
}

export function accountDecisionMail(
  to: string,
  input: { subject: string; heading: string; message: string; actionLabel: string; url: string },
): Mail {
  return actionMail(to, input.subject, {
    heading: input.heading,
    message: input.message,
    actionLabel: input.actionLabel,
    actionUrl: input.url,
    footnote: 'Reply to this email if you have a question.',
  });
}

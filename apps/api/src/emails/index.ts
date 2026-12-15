import { createElement } from 'react';

import type { Mail } from '../lib/mailer.js';
import { ActionEmail, type ActionEmailProps } from './ActionEmail.js';

function actionMail(to: string, subject: string, props: ActionEmailProps): Mail {
  return { to, subject, actionUrl: props.actionUrl, body: createElement(ActionEmail, props) };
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

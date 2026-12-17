import { CONTACT_KIND_LABELS, type ContactInput } from '@nexatech/shared';

import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { contactMessageMail } from '../../emails/index.js';
import { trySendMail } from '../../lib/mailer.js';
import { ContactMessage } from './contactMessage.model.js';

/**
 * Stores a message from the contact form and tells the site owner.
 * A filled honeypot is dropped without a trace, so bots think it worked.
 */
export async function submitContact(input: ContactInput, ip: string): Promise<void> {
  if (input.company) {
    logger.info('Contact form honeypot triggered');
    return;
  }

  const fields = {
    name: input.name,
    email: input.email,
    kind: input.kind,
    budget: input.budget,
    message: input.message,
  };
  await ContactMessage.create({ ...fields, ip });

  // The message is already saved, so a failed email must not fail the request.
  if (env.ADMIN_EMAIL) {
    await trySendMail(
      contactMessageMail(env.ADMIN_EMAIL, { ...fields, kind: CONTACT_KIND_LABELS[fields.kind] }),
    );
  }
}

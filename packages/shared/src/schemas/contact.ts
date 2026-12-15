import { z } from 'zod';

import { CONTACT_KINDS } from '../enums.js';
import { emailSchema } from './common.js';

export const CONTACT_BUDGETS = [
  'Under ₦500,000',
  '₦500,000 to ₦1,500,000',
  '₦1,500,000 or more',
  'Not sure yet',
] as const;

export const contactSchema = z.strictObject({
  kind: z.enum(CONTACT_KINDS, 'Choose what you need'),
  name: z.string().trim().min(2, 'Enter your name').max(80, 'Name is too long'),
  email: emailSchema,
  budget: z.enum(CONTACT_BUDGETS, 'Choose a range'),
  message: z
    .string()
    .trim()
    .min(20, 'Tell me a little more (at least 20 characters)')
    .max(5000, 'Keep it under 5,000 characters'),
  /** Honeypot. People never see this field, so anything in it means a bot. */
  company: z.string().max(200).optional(),
});
export type ContactInput = z.infer<typeof contactSchema>;

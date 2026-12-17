import { z } from 'zod';

import { COURSE_LEVELS } from '../enums.js';

/** NXT-2026-0001-7F3K9Q: the year, a sequence, and a random part so serials cannot be guessed. */
export const certificateSerialSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^NXT-\d{4}-\d{4,8}-[A-Z2-9]{6}$/, 'Check the serial number');

/** What the holder sees. */
export const certificateSchema = z.object({
  serial: z.string(),
  learnerName: z.string(),
  courseTitle: z.string(),
  level: z.enum(COURSE_LEVELS),
  instructorName: z.string(),
  lessonCount: z.number(),
  /** Learning hours, from the length of the required lessons. */
  hours: z.number(),
  issuedAt: z.iso.datetime(),
  revoked: z.boolean(),
});
export type CertificateDetails = z.infer<typeof certificateSchema>;

/** What anyone with the serial sees. Nothing else is public. */
export const certificateCheckSchema = certificateSchema.pick({
  serial: true,
  learnerName: true,
  courseTitle: true,
  issuedAt: true,
  revoked: true,
});
export type CertificateCheck = z.infer<typeof certificateCheckSchema>;

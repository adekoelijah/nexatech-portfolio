import { z } from 'zod';

import { ROLES } from '../enums.js';
import { objectIdSchema } from '../schemas/common.js';

/** The only shape of a user that leaves the API. */
export const meSchema = z.object({
  id: objectIdSchema,
  name: z.string(),
  email: z.string(),
  role: z.enum(ROLES),
  emailVerified: z.boolean(),
  image: z.string().nullable(),
});
export type Me = z.infer<typeof meSchema>;

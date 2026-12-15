import type { Role } from '@nexatech/shared';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by `authenticate` from a verified access token. */
    user?: { id: string; role: Role };
  }
}

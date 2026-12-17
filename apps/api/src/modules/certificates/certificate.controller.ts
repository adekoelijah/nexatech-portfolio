import { certificateSerialSchema } from '@nexatech/shared';
import type { Request, Response } from 'express';

import { sendData } from '../../lib/http.js';
import { currentUser } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { checkCertificate, getOwnCertificate } from './certificate.service.js';

const serialOf = (req: Request) => validate(certificateSerialSchema, req.params.serial);

export async function verify(req: Request, res: Response): Promise<void> {
  // A revocation must show at once.
  res.set('Cache-Control', 'no-store');
  sendData(res, await checkCertificate(serialOf(req)));
}

export async function own(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await getOwnCertificate(serialOf(req), currentUser(req).id));
}

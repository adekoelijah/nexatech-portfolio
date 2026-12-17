import {
  certificateCheckSchema,
  certificateSchema,
  certificateSerialSchema,
} from '@nexatech/shared';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';

import { apiFetch, ApiRequestError } from './api';
import { env } from './env';

export const verifyUrlFor = (serial: string) =>
  `${env.siteUrl.replace(/\/$/, '')}/verify/${serial}`;

/** A badly formed serial, an unknown one and someone else's all look the same. */
function parse(serial: string): string {
  const parsed = certificateSerialSchema.safeParse(serial);
  if (!parsed.success) notFound();
  return parsed.data;
}

const orNotFound = (error: unknown): never => {
  if (error instanceof ApiRequestError && error.status === 404) notFound();
  throw error;
};

export async function getCertificate(serial: string) {
  return apiFetch(`/certificates/${parse(serial)}`, {
    schema: certificateSchema,
    cookie: (await cookies()).toString(),
  }).catch(orNotFound);
}

export function checkCertificate(serial: string) {
  return apiFetch(`/certificates/verify/${parse(serial)}`, {
    schema: certificateCheckSchema,
  }).catch(orNotFound);
}

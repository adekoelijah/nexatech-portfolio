import {
  adminApplicationsSchema,
  adminCoursesSchema,
  adminOverviewSchema,
  adminPaymentsSchema,
  adminSessionsSchema,
  adminUsersSchema,
  auditPageSchema,
  courseOptionsSchema,
  mfaStatusSchema,
  type AdminPeriod,
} from '@nexatech/shared';
import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { z } from 'zod';

import { apiFetch, ApiRequestError } from './api';
import { requireSession } from './session';

/** For pages. Anyone else is shown "not found"; the API checks again on every request. */
export async function requireAdmin() {
  const user = await requireSession('/admin');
  if (user.role !== 'ADMIN') notFound();
  return user;
}

async function read<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  await requireAdmin();
  try {
    return await apiFetch(`/admin${path}`, {
      schema,
      cookie: (await cookies()).toString(),
      userAgent: (await headers()).get('user-agent') ?? '',
    });
  } catch (error) {
    if (
      error instanceof ApiRequestError &&
      (error.code === 'MFA_REQUIRED' || error.code === 'MFA_SETUP_REQUIRED')
    ) {
      redirect('/admin/verify');
    }
    throw error;
  }
}

/** A query string from the values that are set. */
export function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  return search.size ? `?${search}` : '';
}

export const getMfaStatus = () => read('/security/status', mfaStatusSchema);
export const getAdminOverview = (period: AdminPeriod) =>
  read(`/overview${query({ period })}`, adminOverviewSchema);
export const getApplications = () => read('/applications', adminApplicationsSchema);
export const getCoursesForReview = () => read('/courses', adminCoursesSchema);
export const getSellableCourses = () => read('/sellable-courses', courseOptionsSchema);
export const getAdminUsers = (params: { q: string; role?: string; page: number }) =>
  read(`/users${query(params)}`, adminUsersSchema);
export const getAdminPayments = (params: { q: string; status?: string; page: number }) =>
  read(`/payments${query(params)}`, adminPaymentsSchema);
export const getAdminSessions = () => read('/security/sessions', adminSessionsSchema);
export const getAuditLog = (page: number) => read(`/audit${query({ page })}`, auditPageSchema);

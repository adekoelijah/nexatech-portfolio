import {
  studioCourseSchema,
  studioCoursesSchema,
  studioEarningsSchema,
  studioLearnersSchema,
  studioOverviewSchema,
  studioSessionsSchema,
  studioSubmissionsSchema,
  tracksSchema,
} from '@nexatech/shared';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { z } from 'zod';

import { apiFetch, ApiRequestError } from './api';
import { requireSession } from './session';

async function read<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  return apiFetch(`/instructor${path}`, { schema, cookie: (await cookies()).toString() });
}

/** For pages. The API checks the role again on every request. */
export async function requireInstructor(returnTo = '/instructor') {
  const user = await requireSession(returnTo);
  if (user.role === 'LEARNER') redirect('/teach');
  return user;
}

export const getOverview = () => read('/overview', studioOverviewSchema);
export const getStudioCourses = () => read('/courses', studioCoursesSchema);
export const getTracks = () => read('/tracks', tracksSchema);
export const getStudioSessions = () => read('/sessions', studioSessionsSchema);
export const getStudioSubmissions = () => read('/submissions', studioSubmissionsSchema);
export const getStudioLearners = () => read('/learners', studioLearnersSchema);
export const getStudioEarnings = () => read('/earnings', studioEarningsSchema);

export const getStudioCourse = (id: string) =>
  read(`/courses/${encodeURIComponent(id)}`, studioCourseSchema).catch((error: unknown) => {
    // Someone else's course looks the same as a missing one.
    if (error instanceof ApiRequestError && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  });

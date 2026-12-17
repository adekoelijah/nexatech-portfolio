import { lessonViewSchema, resumeSchema } from '@nexatech/shared';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';

import { apiFetch, ApiRequestError } from './api';

/** Someone without access goes to the course page, where they can enroll. */
function handle(slug: string, error: unknown): never {
  if (error instanceof ApiRequestError) {
    if (error.status === 404 || error.status === 400) notFound();
    if (error.status === 403) redirect(`/courses/${slug}`);
  }
  throw error;
}

/** Cached, so the page and its metadata share one request. */
export const getLesson = cache(async (slug: string, lessonId: string) => {
  try {
    return await apiFetch(`/learning/courses/${slug}/lessons/${lessonId}`, {
      schema: lessonViewSchema,
      cookie: (await cookies()).toString(),
    });
  } catch (error) {
    return handle(slug, error);
  }
});

/** The lesson to open when someone picks a course: the first one they have not finished. */
export async function getResumeLessonId(slug: string): Promise<string> {
  try {
    const { lessonId } = await apiFetch(`/learning/courses/${slug}/resume`, {
      schema: resumeSchema,
      cookie: (await cookies()).toString(),
    });
    return lessonId;
  } catch (error) {
    return handle(slug, error);
  }
}

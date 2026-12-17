import { redirect } from 'next/navigation';

import { getResumeLessonId } from '@/lib/lessons.server';

/** Opening a course goes straight to the first lesson the learner has not finished. */
export default async function CoursePage({ params }: PageProps<'/learn/[course]'>) {
  const { course } = await params;
  redirect(`/learn/${course}/${await getResumeLessonId(course)}`);
}

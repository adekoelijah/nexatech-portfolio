import type { findCoursesByIds } from '../catalog/index.js';

export type OutlineCourse = Pick<Awaited<ReturnType<typeof findCoursesByIds>>[number], 'modules'>;

/** Lessons in teaching order, each tagged with its module's number. */
export function outline(course: OutlineCourse) {
  return [...course.modules]
    .sort((a, b) => a.order - b.order)
    .flatMap((module, index) =>
      [...module.lessons]
        .sort((a, b) => a.order - b.order)
        .map((lesson) => ({ lesson, module, moduleNumber: index + 1 })),
    );
}

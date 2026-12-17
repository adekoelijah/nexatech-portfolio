import {
  accountSchema,
  dashboardSchema,
  learnerCoursesSchema,
  teachingSchema,
  type TeachingSession,
  type Account,
  type Dashboard,
  type LearnerCourse,
} from '@nexatech/shared';
import { cookies } from 'next/headers';
import { cache } from 'react';
import type { z } from 'zod';

import { apiFetch } from './api';

async function read<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  return apiFetch(path, { schema, cookie: (await cookies()).toString() });
}

/** The signed-in learner's dashboard. Cached so one request never loads it twice. */
export const getDashboard = cache((): Promise<Dashboard> =>
  read('/learning/dashboard', dashboardSchema),
);

/** Every published course, marked with whether this learner already has it. */
export const getLearnerCourses = cache((): Promise<LearnerCourse[]> =>
  read('/learning/courses', learnerCoursesSchema),
);

/** Classes the signed-in user teaches. Empty for learners. */
export const getTeaching = cache((): Promise<TeachingSession[]> =>
  read('/live/teaching', teachingSchema),
);

export const getAccount = cache((): Promise<Account> => read('/account', accountSchema));

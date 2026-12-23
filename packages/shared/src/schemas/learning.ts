import { z } from 'zod';

import { COURSE_FORMATS, COURSE_LEVELS } from '../enums.js';

import { objectIdSchema } from './common.js';

export const enrollSchema = z.strictObject({
  courseSlug: z.string().regex(/^[a-z0-9-]{1,120}$/, 'Unknown course'),
});
export type EnrollInput = z.infer<typeof enrollSchema>;

/**
 * What choosing a course did. The server decides: a free course is ACTIVE straight away, a paid
 * one is PENDING until the payment is confirmed. `lessonId` is where the learner can start now.
 */
export const enrollResultSchema = z.object({
  status: z.enum(['ACTIVE', 'PENDING']),
  lessonId: objectIdSchema.nullable(),
});
export type EnrollResult = z.infer<typeof enrollResultSchema>;

export const submitAssignmentSchema = z.strictObject({
  lessonId: objectIdSchema,
  repoUrl: z
    .string()
    .trim()
    .max(300, 'That link is too long')
    .regex(
      /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/,
      'Enter a link like https://github.com/you/repo',
    ),
  liveUrl: z
    .string()
    .trim()
    .max(300, 'That link is too long')
    .regex(/^https:\/\/[^\s/$.?#][^\s]*$/i, 'Enter a link that starts with https://')
    .optional(),
});
export type SubmitAssignmentInput = z.infer<typeof submitAssignmentSchema>;

const date = z.iso.datetime();

/** Everything the learner dashboard shows, in one response. */
export const dashboardSchema = z.object({
  courses: z.array(
    z.object({
      slug: z.string(),
      title: z.string(),
      percent: z.number().min(0).max(100),
      completedLessons: z.number(),
      totalLessons: z.number(),
      nextLesson: z.string().nullable(),
    }),
  ),
  nextSession: z
    .object({
      id: objectIdSchema,
      title: z.string(),
      courseTitle: z.string(),
      moduleNumber: z.number().nullable(),
      startsAt: date,
      durationMin: z.number(),
    })
    .nullable(),
  /** Every class in the next 30 days, soonest first, each listed once. */
  sessions: z.array(
    z.object({
      id: objectIdSchema,
      title: z.string(),
      courseTitle: z.string(),
      startsAt: date,
      durationMin: z.number(),
    }),
  ),
  /** The next 7 days, without the class already shown as `nextSession`. */
  week: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['LIVE', 'DUE', 'QUIZ']),
      title: z.string(),
      courseTitle: z.string(),
      at: date,
    }),
  ),
  assignments: z.array(
    z.object({
      lessonId: objectIdSchema,
      title: z.string(),
      courseTitle: z.string(),
      status: z.enum(['TO_SUBMIT', 'SUBMITTED', 'PASSED', 'NEEDS_WORK']),
      feedback: z.string().nullable(),
      dueAt: date.nullable(),
    }),
  ),
  certificates: z.array(z.object({ serial: z.string(), courseTitle: z.string(), issuedAt: date })),
  notifications: z.array(
    z.object({
      id: objectIdSchema,
      title: z.string(),
      link: z.string(),
      read: z.boolean(),
      createdAt: date,
    }),
  ),
});
export type Dashboard = z.infer<typeof dashboardSchema>;

export const learnerCoursesSchema = z.array(
  z.object({
    slug: z.string(),
    title: z.string(),
    summary: z.string(),
    level: z.enum(COURSE_LEVELS),
    format: z.enum(COURSE_FORMATS),
    track: z.string(),
    lessons: z.number(),
    /** In naira. */
    price: z.number(),
    enrolled: z.boolean(),
    /** PENDING: a seat is held and payment is awaited. */
    state: z.enum(['NONE', 'PENDING', 'ACTIVE', 'COMPLETED']),
  }),
);
export type LearnerCourse = z.infer<typeof learnerCoursesSchema>[number];

import { z } from 'zod';

import {
  COURSE_FORMATS,
  COURSE_LEVELS,
  COURSE_STATUSES,
  LESSON_TYPES,
  LIVE_SESSION_STATUSES,
  PAYOUT_STATUSES,
  SUBMISSION_STATUSES,
} from '../enums.js';
import { objectIdSchema } from './common.js';

/* Everything the instructor's screens send and receive. Money is in naira. */

const date = z.iso.datetime();
const text = (min: number, max: number, missing: string) =>
  z.string().trim().min(min, missing).max(max, `Use at most ${max} characters`);

export const courseDetailsSchema = z.strictObject({
  title: text(8, 100, 'Use at least 8 characters'),
  summary: text(20, 200, 'Say what learners get, in at least 20 characters'),
  description: text(40, 4000, 'Describe the course in at least 40 characters'),
  trackId: objectIdSchema,
  level: z.enum(COURSE_LEVELS),
  format: z.enum(COURSE_FORMATS),
  priceNgn: z
    .number('Enter a price, or 0 for a free course')
    .int('Use whole naira')
    .min(0, 'The price cannot be negative')
    .max(2_000_000, 'That price is too high')
    .refine((price) => price === 0 || price >= 1000, 'Charge at least ₦1,000, or 0 for free'),
});
export type CourseDetailsInput = z.infer<typeof courseDetailsSchema>;

/** REPLAY lessons are created by recordings, not by hand. */
export const EDITABLE_LESSON_TYPES = LESSON_TYPES.filter((type) => type !== 'REPLAY');

export const outlineLessonSchema = z.strictObject({
  /** Absent for a new lesson. */
  id: objectIdSchema.optional(),
  title: text(2, 160, 'Name this lesson'),
  type: z.enum(LESSON_TYPES),
  durationMin: z.number().int().min(0).max(600, 'Use at most 600 minutes'),
  dueAt: date.nullable(),
  isFreePreview: z.boolean(),
  required: z.boolean(),
});
export type OutlineLesson = z.infer<typeof outlineLessonSchema>;

export const outlineSchema = z.strictObject({
  modules: z
    .array(
      z.strictObject({
        id: objectIdSchema.optional(),
        title: text(2, 120, 'Name this module'),
        lessons: z.array(outlineLessonSchema).max(60, 'A module holds at most 60 lessons'),
      }),
    )
    .max(30, 'A course holds at most 30 modules'),
});
export type OutlineInput = z.infer<typeof outlineSchema>;

export const studioCourseRowSchema = z.object({
  id: objectIdSchema,
  slug: z.string(),
  title: z.string(),
  status: z.enum(COURSE_STATUSES),
  learners: z.number(),
  /** Share of learners who finished, or null before anyone has enrolled. */
  completion: z.number().nullable(),
  earnings: z.number(),
});
export type StudioCourseRow = z.infer<typeof studioCourseRowSchema>;
export const studioCoursesSchema = z.array(studioCourseRowSchema);

export const studioCourseSchema = courseDetailsSchema.extend({
  id: objectIdSchema,
  slug: z.string(),
  status: z.enum(COURSE_STATUSES),
  learners: z.number(),
  modules: z.array(
    z.object({
      id: objectIdSchema,
      title: z.string(),
      lessons: z.array(outlineLessonSchema.extend({ id: objectIdSchema })),
    }),
  ),
});
export type StudioCourse = z.infer<typeof studioCourseSchema>;

export const tracksSchema = z.array(z.object({ id: objectIdSchema, name: z.string() }));
export type TrackOption = z.infer<typeof tracksSchema>[number];

export const createdSchema = z.object({ id: objectIdSchema });

export const scheduleSessionSchema = z.strictObject({
  courseId: objectIdSchema,
  title: text(4, 120, 'Give the class a title'),
  startsAt: z.iso.datetime('Choose a date and time'),
  durationMin: z.number().int().min(15, 'At least 15 minutes').max(240, 'At most 4 hours'),
});
export type ScheduleSessionInput = z.infer<typeof scheduleSessionSchema>;

export const studioSessionSchema = z.object({
  id: objectIdSchema,
  title: z.string(),
  courseTitle: z.string(),
  startsAt: date,
  durationMin: z.number(),
  status: z.enum(LIVE_SESSION_STATUSES),
  attended: z.number(),
});
export type StudioSession = z.infer<typeof studioSessionSchema>;
export const studioSessionsSchema = z.object({
  upcoming: z.array(studioSessionSchema),
  past: z.array(studioSessionSchema),
});

export const studioSubmissionSchema = z.object({
  id: objectIdSchema,
  learnerName: z.string(),
  courseTitle: z.string(),
  lessonTitle: z.string(),
  repoUrl: z.string(),
  status: z.enum(SUBMISSION_STATUSES),
  feedback: z.string().nullable(),
  submittedAt: date,
});
export type StudioSubmission = z.infer<typeof studioSubmissionSchema>;
export const studioSubmissionsSchema = z.object({
  waiting: z.array(studioSubmissionSchema),
  graded: z.array(studioSubmissionSchema),
});

export const gradeSchema = z
  .strictObject({
    status: z.enum(['PASSED', 'NEEDS_WORK']),
    feedback: z.string().trim().max(2000, 'Use at most 2000 characters'),
  })
  .refine((value) => value.status === 'PASSED' || value.feedback.length >= 10, {
    path: ['feedback'],
    message: 'Tell the learner what to change',
  });
export type GradeInput = z.infer<typeof gradeSchema>;

export const studioLearnersSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    courseTitle: z.string(),
    percent: z.number(),
    completed: z.boolean(),
    enrolledAt: date,
  }),
);
export type StudioLearner = z.infer<typeof studioLearnersSchema>[number];

const monthSchema = z.object({
  /** Like "2026-12". */
  month: z.string(),
  amount: z.number(),
});
const saleSchema = z.object({
  id: z.string(),
  courseTitle: z.string(),
  amount: z.number(),
  paidAt: date,
});

export const studioEarningsSchema = z.object({
  thisMonth: z.number(),
  total: z.number(),
  /** Null until a sale shows what the rate is. */
  commissionPercent: z.number().nullable(),
  bankLast4: z.string().nullable(),
  monthly: z.array(monthSchema),
  sales: z.array(saleSchema),
  payouts: z.array(
    z.object({
      id: z.string(),
      amount: z.number(),
      status: z.enum(PAYOUT_STATUSES),
      settledAt: date.nullable(),
    }),
  ),
});
export type StudioEarnings = z.infer<typeof studioEarningsSchema>;

export const studioOverviewSchema = z.object({
  earnings: studioEarningsSchema,
  activeLearners: z.number(),
  liveCourses: z.number(),
  rating: z.object({ average: z.number().nullable(), count: z.number() }),
  nextSession: studioSessionSchema.nullable(),
  waiting: z.number(),
  queue: z.array(studioSubmissionSchema),
  courses: studioCoursesSchema,
});
export type StudioOverview = z.infer<typeof studioOverviewSchema>;

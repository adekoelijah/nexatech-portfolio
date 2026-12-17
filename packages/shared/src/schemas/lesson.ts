import { z } from 'zod';

import { LESSON_TYPES, RESOURCE_KINDS, SUBMISSION_STATUSES } from '../enums.js';

import { objectIdSchema } from './common.js';

const date = z.iso.datetime();

/** The share of answers a learner must get right to pass a quiz. */
export const QUIZ_PASS_PERCENT = 70;

export const saveNoteSchema = z.strictObject({
  body: z.string().max(20_000, 'That note is too long'),
});
export type SaveNoteInput = z.infer<typeof saveNoteSchema>;

export const watchProgressSchema = z.strictObject({
  watchSeconds: z.number().int().min(0).max(86_400),
});
export type WatchProgressInput = z.infer<typeof watchProgressSchema>;

export const submitQuizSchema = z.strictObject({
  answers: z.array(z.number().int().min(0).max(19)).min(1).max(50),
});
export type SubmitQuizInput = z.infer<typeof submitQuizSchema>;

const outlineLessonSchema = z.object({
  id: objectIdSchema,
  title: z.string(),
  type: z.enum(LESSON_TYPES),
  durationMin: z.number(),
  dueAt: date.nullable(),
  state: z.enum(['DONE', 'CURRENT', 'TODO']),
  /** A preview learner can open only the free lessons. */
  locked: z.boolean(),
  /** Questions in a quiz, so the outline can say "10 Qs". */
  questions: z.number().nullable(),
});

/** Everything the lesson page shows, in one response. Quiz answers are never included. */
export const lessonViewSchema = z.object({
  course: z.object({ slug: z.string(), title: z.string() }),
  lesson: z.object({
    id: objectIdSchema,
    title: z.string(),
    type: z.enum(LESSON_TYPES),
    moduleNumber: z.number(),
    moduleTitle: z.string(),
    durationMin: z.number(),
    dueAt: date.nullable(),
    isFreePreview: z.boolean(),
  }),
  /** PREVIEW: not enrolled, reading a free lesson. Nothing is saved. */
  access: z.enum(['ENROLLED', 'PREVIEW']),
  completed: z.boolean(),
  watchSeconds: z.number(),
  hasVideo: z.boolean(),
  content: z.object({
    body: z.string(),
    resources: z.array(
      z.object({ label: z.string(), url: z.string(), kind: z.enum(RESOURCE_KINDS) }),
    ),
    quiz: z
      .object({
        passPercent: z.number(),
        best: z.number().nullable(),
        questions: z.array(z.object({ prompt: z.string(), options: z.array(z.string()) })),
      })
      .nullable(),
  }),
  note: z.string(),
  submission: z
    .object({
      status: z.enum(SUBMISSION_STATUSES),
      repoUrl: z.string(),
      liveUrl: z.string().nullable(),
      feedback: z.string().nullable(),
      submittedAt: date,
    })
    .nullable(),
  progress: z.object({
    percent: z.number().min(0).max(100),
    completed: z.number(),
    total: z.number(),
  }),
  modules: z.array(
    z.object({
      id: objectIdSchema,
      number: z.number(),
      title: z.string(),
      lessons: z.array(outlineLessonSchema),
    }),
  ),
  next: z.object({ id: objectIdSchema, title: z.string() }).nullable(),
});
export type LessonView = z.infer<typeof lessonViewSchema>;
export type PlayerLesson = LessonView['modules'][number]['lessons'][number];

export const resumeSchema = z.object({ lessonId: objectIdSchema });

export const completionSchema = z.object({
  percent: z.number().min(0).max(100),
  next: z.object({ id: objectIdSchema, title: z.string() }).nullable(),
  /** Set when this lesson finished the course and a certificate was issued. */
  certificate: z.string().nullable(),
});
export type CompletionResult = z.infer<typeof completionSchema>;

export const quizResultSchema = z.object({
  score: z.number().min(0).max(100),
  passed: z.boolean(),
  correct: z.number(),
  total: z.number(),
  /** Right or wrong for each question, in order. The right answer is not revealed. */
  results: z.array(z.boolean()),
  completion: completionSchema.nullable(),
});
export type QuizResult = z.infer<typeof quizResultSchema>;

export const playbackSchema = z.object({
  /** Best quality first. */
  sources: z.array(z.object({ label: z.string(), url: z.string() })).min(1),
  expiresAt: date,
});
export type Playback = z.infer<typeof playbackSchema>;

import type {
  GradeInput,
  ScheduleSessionInput,
  StudioCourse,
  StudioCourseRow,
  StudioEarnings,
  StudioLearner,
  StudioOverview,
  StudioSession,
  StudioSubmission,
} from '@nexatech/shared';

import { AppError } from '../../lib/errors.js';
import { findInstructorPayouts, findInstructorSales } from '../billing/index.js';
import * as catalog from '../catalog/index.js';
import * as learning from '../learning/index.js';
import * as live from '../live/index.js';
import { findNamesByIds } from '../users/index.js';
import { findBankLast4 } from './application.service.js';

const KOBO = 100;
/** Nigeria is an hour ahead of UTC all year, and months turn over on its clock. */
const WAT_MS = 60 * 60 * 1000;
const monthOf = (date: Date) => new Date(date.getTime() + WAT_MS).toISOString().slice(0, 7);

function lastMonths(now: Date, count: number): string[] {
  const local = new Date(now.getTime() + WAT_MS);
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - (count - 1 - i), 1))
      .toISOString()
      .slice(0, 7),
  );
}

const titlesOf = (courses: { _id: { toString(): string }; title: string }[]) =>
  new Map(courses.map((c) => [c._id.toString(), c.title]));

export async function getEarnings(instructorId: string, now = new Date()): Promise<StudioEarnings> {
  const [sales, payouts, bankLast4, courses] = await Promise.all([
    findInstructorSales(instructorId),
    findInstructorPayouts(instructorId),
    findBankLast4(instructorId),
    catalog.findInstructorCourses(instructorId),
  ]);
  const titles = titlesOf(courses);
  const byMonth = new Map<string, number>();
  for (const sale of sales) {
    const month = monthOf(sale.paidAt);
    byMonth.set(month, (byMonth.get(month) ?? 0) + sale.amount);
  }
  const rate = sales[0]?.commissionBps;
  return {
    thisMonth: (byMonth.get(monthOf(now)) ?? 0) / KOBO,
    total: sales.reduce((sum, sale) => sum + sale.amount, 0) / KOBO,
    commissionPercent: rate === undefined ? null : rate / 100,
    bankLast4,
    monthly: lastMonths(now, 6).map((month) => ({
      month,
      amount: (byMonth.get(month) ?? 0) / KOBO,
    })),
    sales: sales.slice(0, 50).map((sale) => ({
      id: sale._id.toString(),
      courseTitle: titles.get(sale.courseId.toString()) ?? 'Course',
      amount: sale.amount / KOBO,
      paidAt: sale.paidAt.toISOString(),
    })),
    payouts: payouts.map((payout) => ({
      id: payout._id.toString(),
      amount: payout.amount / KOBO,
      status: payout.status,
      settledAt: payout.settledAt?.toISOString() ?? null,
    })),
  };
}

export async function listCourses(instructorId: string): Promise<StudioCourseRow[]> {
  const courses = await catalog.findInstructorCourses(instructorId);
  const [enrollments, sales] = await Promise.all([
    learning.findEnrollmentsForCourses(courses.map((c) => c._id)),
    findInstructorSales(instructorId),
  ]);
  return courses.map((course) => {
    const id = course._id.toString();
    const mine = enrollments.filter((e) => e.courseId.toString() === id);
    const finished = mine.filter((e) => e.status === 'COMPLETED').length;
    return {
      id,
      slug: course.slug,
      title: course.title,
      status: course.status,
      learners: mine.length,
      completion: mine.length ? Math.round((finished / mine.length) * 100) : null,
      earnings:
        sales.filter((s) => s.courseId.toString() === id).reduce((sum, s) => sum + s.amount, 0) /
        KOBO,
    };
  });
}

async function describeSessions(
  instructorId: string,
  sessions: Awaited<ReturnType<typeof live.findInstructorSessions>>['past'],
): Promise<StudioSession[]> {
  const [courses, attended] = await Promise.all([
    catalog.findInstructorCourses(instructorId),
    live.attendanceCounts(sessions.map((s) => s._id)),
  ]);
  const titles = titlesOf(courses);
  return sessions.map((session) => ({
    id: session._id.toString(),
    title: session.title,
    courseTitle: titles.get(session.courseId.toString()) ?? 'Course',
    startsAt: session.startsAt.toISOString(),
    durationMin: session.durationMin,
    status: session.status,
    attended: attended.get(session._id.toString()) ?? 0,
  }));
}

export async function listSessions(instructorId: string) {
  const { upcoming, past } = await live.findInstructorSessions(instructorId);
  return {
    upcoming: await describeSessions(instructorId, upcoming),
    past: await describeSessions(instructorId, past),
  };
}

export async function listSubmissions(instructorId: string) {
  const { waiting, graded } = await learning.findSubmissionsFor(instructorId);
  const all = [...waiting, ...graded];
  const [courses, names] = await Promise.all([
    catalog.findCoursesByIds(all.map((s) => s.courseId)),
    findNamesByIds(all.map((s) => s.userId)),
  ]);
  const titles = titlesOf(courses);
  const lessons = new Map(
    courses.flatMap((c) =>
      c.modules.flatMap((m) => m.lessons.map((l) => [l._id.toString(), l.title] as const)),
    ),
  );
  const describe = (submission: (typeof all)[number]): StudioSubmission => ({
    id: submission._id.toString(),
    learnerName: names.get(submission.userId.toString()) ?? 'Learner',
    courseTitle: titles.get(submission.courseId.toString()) ?? 'Course',
    lessonTitle: lessons.get(submission.lessonId.toString()) ?? 'Assignment',
    repoUrl: submission.repoUrl,
    status: submission.status,
    feedback: submission.feedback ?? null,
    submittedAt: submission.createdAt.toISOString(),
  });
  return { waiting: waiting.map(describe), graded: graded.map(describe) };
}

export async function listLearners(instructorId: string): Promise<StudioLearner[]> {
  const courses = await catalog.findInstructorCourses(instructorId);
  const enrollments = await learning.findEnrollmentsForCourses(courses.map((c) => c._id));
  const titles = titlesOf(courses);
  // Names only: instructors have no need for learners' email addresses.
  const names = await findNamesByIds(enrollments.map((e) => e.userId));
  return enrollments.map((enrollment) => ({
    id: enrollment._id.toString(),
    name: names.get(enrollment.userId.toString()) ?? 'Learner',
    courseTitle: titles.get(enrollment.courseId.toString()) ?? 'Course',
    percent: enrollment.progress?.percent ?? 0,
    completed: enrollment.status === 'COMPLETED',
    enrolledAt: enrollment.createdAt.toISOString(),
  }));
}

export async function getOverview(instructorId: string): Promise<StudioOverview> {
  const [earnings, courses, sessions, submissions, owned] = await Promise.all([
    getEarnings(instructorId),
    listCourses(instructorId),
    listSessions(instructorId),
    listSubmissions(instructorId),
    catalog.findInstructorCourses(instructorId),
  ]);
  const ids = owned.map((c) => c._id);
  const [rating, enrollments] = await Promise.all([
    catalog.ratingOf(ids),
    learning.findEnrollmentsForCourses(ids),
  ]);
  return {
    earnings,
    activeLearners: new Set(
      enrollments.filter((e) => e.status === 'ACTIVE').map((e) => e.userId.toString()),
    ).size,
    liveCourses: courses.filter((c) => c.status === 'PUBLISHED').length,
    rating,
    nextSession: sessions.upcoming[0] ?? null,
    waiting: submissions.waiting.length,
    queue: submissions.waiting.slice(0, 3),
    courses,
  };
}

export async function getCourse(courseId: string, instructorId: string): Promise<StudioCourse> {
  const course = await catalog.getOwnCourse(courseId, instructorId);
  const rows = await listCourses(instructorId);
  return { ...course, learners: rows.find((r) => r.id === courseId)?.learners ?? 0 };
}

/** Learners of the course who belong to this cohort, or to none. */
async function classmates(courseId: string, instructorId: string) {
  const courses = await catalog.findInstructorCourses(instructorId);
  const course = courses.find((c) => c._id.toString() === courseId);
  if (!course) throw new AppError(404, 'NOT_FOUND', 'Course not found');
  const enrollments = await learning.findEnrollmentsForCourses([course._id]);
  return { course, learnerIds: enrollments.map((e) => e.userId) };
}

export async function scheduleSession(
  instructorId: string,
  { courseId, title, startsAt, durationMin }: ScheduleSessionInput,
): Promise<string> {
  const start = new Date(startsAt);
  const fail = (message: string) =>
    new AppError(400, 'VALIDATION_ERROR', message, { startsAt: message });
  if (start.getTime() <= Date.now()) throw fail('Choose a time in the future');
  if (start.getTime() > Date.now() + 366 * 24 * 60 * 60 * 1000) {
    throw fail('Choose a date within a year');
  }
  const { course, learnerIds } = await classmates(courseId, instructorId);
  const id = await live.createSession({
    cohortId: await catalog.ensureCohort(course._id, start),
    courseId: course._id,
    instructorId,
    title,
    startsAt: start,
    durationMin,
  });
  await learning.notifyUsers(learnerIds, {
    type: 'CLASS_SCHEDULED',
    title: `New live class: ${title}`,
    link: '/live',
  });
  return id;
}

export async function cancelSession(sessionId: string, instructorId: string): Promise<void> {
  const session = await live.cancelSession(sessionId, instructorId);
  const { learnerIds } = await classmates(session.courseId.toString(), instructorId);
  await learning.notifyUsers(learnerIds, {
    type: 'CLASS_CANCELLED',
    title: `Class cancelled: ${session.title}`,
    link: '/live',
  });
}

export const gradeSubmission = (id: string, instructorId: string, input: GradeInput) =>
  learning.gradeSubmission(id, instructorId, input);

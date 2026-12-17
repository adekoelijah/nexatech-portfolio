import type { Dashboard } from '@nexatech/shared';
import mongoose from 'mongoose';

import { findCoursesByIds } from '../catalog/index.js';
import { findCertificatesForUser } from '../certificates/index.js';
import { issueEarnedCertificates } from './completion.service.js';
import { findUpcomingSessions } from '../live/index.js';
import { Enrollment } from './enrollment.model.js';
import { Notification } from './notification.model.js';
import { outline } from './outline.js';
import { Submission } from './submission.model.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

export async function getDashboard(userId: string, now = new Date()): Promise<Dashboard> {
  const enrollments = await Enrollment.find({
    userId,
    status: mongoose.trusted({ $in: ['ACTIVE', 'COMPLETED'] }),
  })
    .sort({ updatedAt: -1 })
    .lean();
  const courseIds = enrollments.map((e) => e.courseId);
  const weekEnd = new Date(now.getTime() + WEEK_MS);

  // Covers any way a course was finished, and certificates for courses finished earlier.
  await issueEarnedCertificates(userId);

  const [courses, sessions, submissions, certificates, notifications] = await Promise.all([
    findCoursesByIds(courseIds),
    findUpcomingSessions(courseIds, now, new Date(now.getTime() + 30 * DAY_MS)),
    Submission.find({ userId }).sort({ createdAt: -1 }).select('lessonId status feedback').lean(),
    findCertificatesForUser(userId),
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  const courseById = new Map(courses.map((c) => [c._id.toString(), c]));
  // Newest first, so the first status seen for a lesson is the current one.
  const submissionByLesson = new Map<string, (typeof submissions)[number]>();
  for (const submission of submissions) {
    const key = submission.lessonId.toString();
    if (!submissionByLesson.has(key)) submissionByLesson.set(key, submission);
  }
  // Only sessions of the learner's own cohort, when they belong to one.
  const cohortByCourse = new Map(
    enrollments.map((e) => [e.courseId.toString(), e.cohortId?.toString()]),
  );
  const mine = sessions.filter((session) => {
    const cohort = cohortByCourse.get(session.courseId.toString());
    return !cohort || session.cohortId.toString() === cohort;
  });

  const result: Dashboard = {
    courses: [],
    nextSession: null,
    sessions: [],
    week: [],
    assignments: [],
    certificates: certificates.map((c) => ({
      serial: c.serial,
      courseTitle: c.courseTitle,
      issuedAt: c.issuedAt.toISOString(),
    })),
    notifications: notifications.map((n) => ({
      id: n._id.toString(),
      title: n.title,
      link: n.link,
      read: Boolean(n.readAt),
      createdAt: n.createdAt.toISOString(),
    })),
  };

  for (const enrollment of enrollments) {
    const course = courseById.get(enrollment.courseId.toString());
    if (!course) continue;
    const lessons = outline(course);
    const done = new Set(
      enrollment.progress?.lessons.filter((l) => l.completedAt).map((l) => l.lessonId.toString()),
    );
    const next = lessons.find(({ lesson }) => !done.has(lesson._id.toString()));

    if (enrollment.status === 'ACTIVE') {
      result.courses.push({
        slug: course.slug,
        title: course.title,
        percent: enrollment.progress?.percent ?? 0,
        completedLessons: lessons.filter(({ lesson }) => done.has(lesson._id.toString())).length,
        totalLessons: lessons.length,
        nextLesson: next?.lesson.title ?? null,
      });
    }

    for (const { lesson } of lessons) {
      const id = lesson._id.toString();
      const latest = submissionByLesson.get(id);
      const submitted = latest?.status;
      const due = lesson.dueAt ?? null;
      const dueThisWeek = due !== null && due >= now && due <= weekEnd;

      if (lesson.type === 'ASSIGNMENT' && (submitted || due)) {
        result.assignments.push({
          lessonId: id,
          title: lesson.title,
          courseTitle: course.title,
          status: submitted ?? 'TO_SUBMIT',
          feedback: latest?.feedback ?? null,
          dueAt: due?.toISOString() ?? null,
        });
      }
      const open = lesson.type === 'QUIZ' ? !done.has(id) : !submitted;
      if (dueThisWeek && open && (lesson.type === 'ASSIGNMENT' || lesson.type === 'QUIZ')) {
        result.week.push({
          id,
          kind: lesson.type === 'QUIZ' ? 'QUIZ' : 'DUE',
          title: lesson.title,
          courseTitle: course.title,
          at: due.toISOString(),
        });
      }
    }
  }

  // The same class entered twice (say, rescheduled by copying it) is listed once.
  const listed = new Set<string>();
  for (const session of mine) {
    const course = courseById.get(session.courseId.toString());
    if (!course) continue;
    const endsAt = session.startsAt.getTime() + session.durationMin * 60_000;
    if (endsAt < now.getTime()) continue;
    // Compared to the minute: two entries for one class rarely agree to the millisecond.
    const minute = Math.floor(session.startsAt.getTime() / 60_000);
    const key = [course._id, minute, session.title.trim().toLowerCase()].join();
    if (listed.has(key)) continue;
    listed.add(key);

    const item = {
      id: session._id.toString(),
      title: session.title,
      courseTitle: course.title,
      startsAt: session.startsAt.toISOString(),
      durationMin: session.durationMin,
    };
    result.sessions.push(item);

    if (!result.nextSession) {
      // The module being studied is the one holding the next unfinished lesson.
      const enrollment = enrollments.find((e) => e.courseId.equals(course._id));
      const done = new Set(
        enrollment?.progress?.lessons
          .filter((l) => l.completedAt)
          .map((l) => l.lessonId.toString()),
      );
      const current = outline(course).find(({ lesson }) => !done.has(lesson._id.toString()));
      result.nextSession = { ...item, moduleNumber: current?.moduleNumber ?? null };
    } else if (session.startsAt <= weekEnd) {
      result.week.push({
        id: item.id,
        kind: 'LIVE',
        title: item.title,
        courseTitle: item.courseTitle,
        at: item.startsAt,
      });
    }
  }

  result.week.sort((a, b) => a.at.localeCompare(b.at));
  // Work still to hand in comes first, soonest deadline first.
  const rank = { TO_SUBMIT: 0, NEEDS_WORK: 1, SUBMITTED: 2, PASSED: 3 };
  result.assignments.sort(
    (a, b) => rank[a.status] - rank[b.status] || (a.dueAt ?? '').localeCompare(b.dueAt ?? ''),
  );
  return result;
}

export async function markNotificationsRead(userId: string): Promise<void> {
  await Notification.updateMany({ userId, readAt: null }, { $set: { readAt: new Date() } });
}

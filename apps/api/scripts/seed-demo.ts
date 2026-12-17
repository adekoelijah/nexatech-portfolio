/**
 * Fills one learner's dashboard with sample activity, for design review and testing.
 *
 *   npm run seed:demo -- you@example.com            add (or refresh the dates of) the sample data
 *   npm run seed:demo -- you@example.com --remove   take it away again
 *
 * Refuses to run in production. It also gives a few lessons of the sample courses a due date.
 */
import mongoose, { type Types } from 'mongoose';

import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env, isProduction } from '../src/config/env.js';
import { Cohort } from '../src/modules/catalog/cohort.model.js';
import { Course } from '../src/modules/catalog/course.model.js';
import { Certificate } from '../src/modules/certificates/certificate.model.js';
import { Enrollment } from '../src/modules/learning/enrollment.model.js';
import { Notification } from '../src/modules/learning/notification.model.js';
import { Submission } from '../src/modules/learning/submission.model.js';
import { LiveSession } from '../src/modules/live/liveSession.model.js';
import { User } from '../src/modules/users/user.model.js';
import { seedCatalogue } from './seed-catalogue.js';
import { seedLessonContent } from './seed-lesson-content.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const REACT = 'frontend-development-with-react';
const GIT = 'git-and-github-for-beginners';
const HTML = 'html-and-css-foundations';

async function loadCourse(slug: string) {
  const course = await Course.findOne({ slug });
  if (!course) throw new Error(`Course ${slug} is missing`);
  return course;
}

type CourseDoc = Awaited<ReturnType<typeof loadCourse>>;

function lesson(course: CourseDoc, title: string) {
  for (const module of course.modules) {
    const found = module.lessons.find((l) => l.title === title);
    if (found) return found;
  }
  throw new Error(`Lesson "${title}" is missing from ${course.slug}`);
}

function progress(course: CourseDoc, done: number) {
  const lessons = course.modules.flatMap((m) => [...m.lessons]);
  return {
    lessons: lessons.slice(0, done).map((l) => ({ lessonId: l._id, completedAt: new Date() })),
    percent: Math.round((done / lessons.length) * 100),
  };
}

async function remove(userId: Types.ObjectId): Promise<void> {
  const courses = await Promise.all([REACT, GIT, HTML].map(loadCourse));
  const [react] = courses;
  if (!react) return;
  // Only the three sample courses, so other enrollments are left alone.
  const sample = { userId, courseId: mongoose.trusted({ $in: courses.map((c) => c._id) }) };
  await Promise.all([
    Enrollment.deleteMany(sample),
    Submission.deleteMany(sample),
    Certificate.deleteMany(sample),
    Notification.deleteMany({ userId, link: '/dashboard#assignments' }),
  ]);
  // The shared classes go once no sample learner is left in the cohort.
  if (!(await Enrollment.exists({ courseId: react._id }))) {
    await LiveSession.deleteMany({ roomName: mongoose.trusted({ $regex: /^demo-/ }) });
  }
  for (const module of react.modules) for (const item of module.lessons) item.dueAt = undefined;
  await react.save();
}

async function add(userId: Types.ObjectId): Promise<void> {
  const [react, git, html] = await Promise.all([
    loadCourse(REACT),
    loadCourse(GIT),
    loadCourse(HTML),
  ]);
  await remove(userId);

  const now = Date.now();
  const reload = await loadCourse(REACT);
  const signup = lesson(reload, 'Forms and routing');
  signup.type = 'ASSIGNMENT';
  signup.dueAt = new Date(now + 3 * DAY);
  const landing = lesson(reload, 'Responsive layouts');
  landing.type = 'ASSIGNMENT';
  const quiz = lesson(reload, 'Deploying to Vercel');
  quiz.type = 'QUIZ';
  quiz.dueAt = new Date(now + 4 * DAY);
  await reload.save();

  let cohort = await Cohort.findOne({ courseId: react._id });
  cohort ??= await Cohort.create({
    courseId: react._id,
    startsAt: new Date(now - 30 * DAY),
    endsAt: new Date(now + 54 * DAY),
    capacity: 30,
    status: 'RUNNING',
  });

  await Enrollment.create([
    { userId, courseId: git._id, status: 'ACTIVE', progress: progress(git, 2) },
    {
      userId,
      courseId: html._id,
      status: 'COMPLETED',
      completedAt: new Date(now - 14 * DAY),
      progress: progress(html, html.modules.flatMap((m) => [...m.lessons]).length),
    },
  ]);
  // Created last, so it is the most recently active course.
  await Enrollment.create({
    userId,
    courseId: react._id,
    cohortId: cohort._id,
    status: 'ACTIVE',
    progress: progress(reload, 7),
  });

  // Classes belong to the cohort, so every sample learner shares one copy of each.
  const session = (key: string, title: string, startsAt: number) =>
    LiveSession.updateOne(
      { roomName: `demo-${cohort._id.toString()}-${key}` },
      {
        $set: {
          cohortId: cohort._id,
          courseId: react._id,
          instructorId: react.instructorId,
          title,
          startsAt: new Date(startsAt),
          durationMin: 90,
        },
      },
      { upsert: true },
    );
  await Promise.all([
    session('next', 'State, hooks and forms', now + 25 * 60 * 1000),
    session('office', 'Office hours', now + 2 * DAY),
  ]);

  await Submission.create({
    userId,
    courseId: react._id,
    lessonId: landing._id,
    instructorId: react.instructorId,
    repoUrl: 'https://github.com/example/landing-page',
    status: 'PASSED',
    feedback: 'Clean layout. Nice work.',
    gradedAt: new Date(now - DAY),
  });

  // No certificate is written here: the dashboard issues it from the finished lessons.
  await Notification.create({
    userId,
    type: 'ASSIGNMENT_GRADED',
    title: 'Your landing page project passed',
    link: '/dashboard#assignments',
  });
}

export async function seedDemo(email: string, shouldRemove = false): Promise<void> {
  await seedCatalogue();
  await seedLessonContent();
  // Signing in with Google later links to this account, because the email matches.
  const user = await User.findOneAndUpdate(
    { email },
    { $setOnInsert: { email, name: 'Demo Learner', emailVerifiedAt: new Date() } },
    { upsert: true, returnDocument: 'after' },
  );
  if (shouldRemove) await remove(user._id);
  else await add(user._id);
}

if (process.argv[1]?.endsWith('seed-demo.ts')) {
  const email = process.argv[2]?.toLowerCase();
  if (isProduction) throw new Error('Demo data is for development only');
  if (!email?.includes('@'))
    throw new Error('Usage: npm run seed:demo -- you@example.com [--remove]');
  await connectDatabase(env.MONGODB_URI);
  try {
    const removing = process.argv.includes('--remove');
    await seedDemo(email, removing);
    process.stdout.write(`Sample data ${removing ? 'removed' : 'added'}.\n`);
  } finally {
    await disconnectDatabase();
  }
}

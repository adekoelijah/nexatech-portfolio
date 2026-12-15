/**
 * Creates the admin from ADMIN_EMAIL and, outside production, sample catalogue data.
 * Safe to run repeatedly: existing records are left as they are.
 *
 * Seeded accounts have no password. Sign in with an email link, or use "Forgot password".
 */
import type { CourseFormat, CourseLevel, LessonType } from '@nexatech/shared';
import { Types } from 'mongoose';

import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env, isProduction } from '../src/config/env.js';
import { Cohort } from '../src/modules/catalog/cohort.model.js';
import { Course } from '../src/modules/catalog/course.model.js';
import { Track } from '../src/modules/catalog/track.model.js';
import { LessonContent } from '../src/modules/learning/lessonContent.model.js';
import { User } from '../src/modules/users/user.model.js';

const DAY = 24 * 60 * 60 * 1000;

interface SampleCourse {
  slug: string;
  title: string;
  summary: string;
  level: CourseLevel;
  format: CourseFormat;
  priceNgn: number;
  track: 'web' | 'mobile';
  outcomes: string[];
  modules: { title: string; lessons: [title: string, type: LessonType][] }[];
}

const courses: SampleCourse[] = [
  {
    slug: 'full-stack-web-with-nextjs',
    title: 'Full-stack web with Next.js',
    summary: 'Build and deploy a complete web app with Next.js, Express and MongoDB.',
    level: 'INTERMEDIATE',
    format: 'LIVE_COHORT',
    priceNgn: 15_000_000,
    track: 'web',
    outcomes: ['Design a REST API', 'Model data in MongoDB', 'Ship to production'],
    modules: [
      {
        title: 'Foundations',
        lessons: [
          ['How the web request cycle works', 'VIDEO'],
          ['Setting up your workspace', 'TEXT'],
        ],
      },
      {
        title: 'Building the API',
        lessons: [
          ['Routes, controllers and services', 'VIDEO'],
          ['Ship your first endpoint', 'ASSIGNMENT'],
        ],
      },
    ],
  },
  {
    slug: 'javascript-from-zero',
    title: 'JavaScript from zero',
    summary: 'Start programming with JavaScript, at your own pace, on any laptop.',
    level: 'BEGINNER',
    format: 'SELF_PACED',
    priceNgn: 0,
    track: 'web',
    outcomes: ['Read and write JavaScript', 'Work with arrays and objects'],
    modules: [
      {
        title: 'First steps',
        lessons: [
          ['Values and variables', 'TEXT'],
          ['Check your understanding', 'QUIZ'],
        ],
      },
    ],
  },
  {
    slug: 'react-native-essentials',
    title: 'React Native essentials',
    summary: 'Build a mobile app for Android and iOS from one TypeScript codebase.',
    level: 'INTERMEDIATE',
    format: 'SELF_PACED',
    priceNgn: 4_500_000,
    track: 'mobile',
    outcomes: ['Lay out mobile screens', 'Handle navigation and offline data'],
    modules: [
      {
        title: 'Your first app',
        lessons: [
          ['Project setup', 'TEXT'],
          ['Components and layout', 'VIDEO'],
        ],
      },
    ],
  },
];

async function upsertUser(email: string, fields: Record<string, unknown>) {
  return User.findOneAndUpdate(
    { email },
    { $setOnInsert: { email, emailVerifiedAt: new Date(), ...fields } },
    { upsert: true, returnDocument: 'after' },
  );
}

async function upsertTrack(slug: string, name: string, order: number) {
  return Track.findOneAndUpdate(
    { slug },
    { $setOnInsert: { slug, name, order } },
    { upsert: true, returnDocument: 'after' },
  );
}

async function seedSamples(): Promise<void> {
  const instructor = await upsertUser('instructor@example.com', {
    name: 'Sample Instructor',
    role: 'INSTRUCTOR',
    publicSlug: 'sample-instructor',
    instructor: {
      headline: 'Full-stack developer and mentor',
      bio: 'A sample instructor account for local development.',
      commissionBps: 2000,
      approvedAt: new Date(),
    },
  });
  const tracks = {
    web: await upsertTrack('web-development', 'Web development', 1),
    mobile: await upsertTrack('mobile-development', 'Mobile development', 2),
  };

  for (const sample of courses) {
    if (await Course.exists({ slug: sample.slug })) continue;
    const track = tracks[sample.track];
    const courseId = new Types.ObjectId();
    const modules = sample.modules.map((module, moduleIndex) => ({
      title: module.title,
      order: moduleIndex + 1,
      lessons: module.lessons.map(([title, type], lessonIndex) => ({
        _id: new Types.ObjectId(),
        title,
        type,
        order: lessonIndex + 1,
        durationMin: 15,
        isFreePreview: moduleIndex === 0 && lessonIndex === 0,
      })),
    }));

    await LessonContent.insertMany(
      modules
        .flatMap((module) => module.lessons)
        .map((lesson) => ({
          courseId,
          lessonId: lesson._id,
          body: `## ${lesson.title}\n\nSample lesson notes.`,
          ...(lesson.type === 'QUIZ' && {
            quiz: {
              questions: [
                {
                  prompt: 'Which keyword declares a variable that cannot be reassigned?',
                  options: ['let', 'const', 'var'],
                  answerIndex: 1,
                },
              ],
            },
          }),
        })),
    );

    await Course.create({
      _id: courseId,
      slug: sample.slug,
      title: sample.title,
      summary: sample.summary,
      description: sample.summary,
      outcomes: sample.outcomes,
      level: sample.level,
      format: sample.format,
      status: 'PUBLISHED',
      price: { ngn: sample.priceNgn },
      trackId: track._id,
      trackName: track.name,
      instructorId: instructor._id,
      modules,
      publishedAt: new Date(),
    });

    if (sample.format === 'LIVE_COHORT') {
      const startsAt = new Date(Date.now() + 30 * DAY);
      await Cohort.create({
        courseId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 56 * DAY),
        capacity: 30,
      });
    }
  }
}

if (!env.ADMIN_EMAIL) throw new Error('Set ADMIN_EMAIL in apps/api/.env before seeding');

await connectDatabase(env.MONGODB_URI);
try {
  const email = env.ADMIN_EMAIL.toLowerCase();
  const admin = await upsertUser(email, { name: 'NexaTech Admin', role: 'ADMIN' });
  if (admin.role !== 'ADMIN') {
    process.stdout.write('ADMIN_EMAIL belongs to an existing non-admin account; left unchanged.\n');
  }
  if (!isProduction) await seedSamples();
  process.stdout.write('Seed complete.\n');
} finally {
  await disconnectDatabase();
}

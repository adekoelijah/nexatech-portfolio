/**
 * Writes the course catalogue shown on the website into the database, so learners can enrol.
 * The catalogue file in the web app is the single source. Safe to run again: it updates titles,
 * summaries and prices, and never touches the outline of a course that already exists.
 */
import type { LessonType } from '@nexatech/shared';
import { Types } from 'mongoose';

import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Course } from '../src/modules/catalog/course.model.js';
import { Track } from '../src/modules/catalog/track.model.js';
import { User } from '../src/modules/users/user.model.js';

interface CatalogueCourse {
  slug: string;
  title: string;
  summary: string;
  format: 'Live cohort' | 'Self-paced';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  priceNgn: number;
  tracks: string[];
  outcomes: string[];
  modules: { title: string; lessons: string[] }[];
}

const lessonType = (title: string): LessonType => {
  if (/\bquiz\b/i.test(title)) return 'QUIZ';
  return /project/i.test(title) ? 'ASSIGNMENT' : 'VIDEO';
};

export async function seedCatalogue(): Promise<number> {
  // A computed path keeps the web app's types out of the API's type check.
  const source = new URL('../../web/src/lib/course-catalogue.ts', import.meta.url).href;
  const { academyCourses } = (await import(source)) as { academyCourses: CatalogueCourse[] };

  const platform = await User.findOneAndUpdate(
    { email: 'courses@nexatech.invalid' },
    {
      $setOnInsert: {
        email: 'courses@nexatech.invalid',
        name: 'NexaTech Institute',
        role: 'INSTRUCTOR',
      },
    },
    { upsert: true, returnDocument: 'after' },
  );

  for (const [order, course] of academyCourses.entries()) {
    const slug = course.tracks[0] ?? 'general';
    const track = await Track.findOneAndUpdate(
      { slug },
      {
        $set: { name: slug === 'ui-ux' ? 'UI/UX' : slug.charAt(0).toUpperCase() + slug.slice(1) },
        $setOnInsert: { slug, order },
      },
      { upsert: true, returnDocument: 'after' },
    );
    await Course.updateOne(
      { slug: course.slug },
      {
        $set: {
          title: course.title,
          summary: course.summary,
          description: course.summary,
          outcomes: course.outcomes,
          level: course.level.toUpperCase(),
          format: course.format === 'Live cohort' ? 'LIVE_COHORT' : 'SELF_PACED',
          price: { ngn: course.priceNgn * 100 },
          trackId: track._id,
          trackName: track.name,
          instructorId: platform._id,
          ownedByPlatform: true,
          status: 'PUBLISHED',
        },
        $setOnInsert: {
          publishedAt: new Date(),
          modules: course.modules.map((module, m) => ({
            _id: new Types.ObjectId(),
            title: module.title,
            order: m + 1,
            lessons: module.lessons.map((title, l) => ({
              _id: new Types.ObjectId(),
              title,
              type: lessonType(title),
              order: l + 1,
              durationMin: 15,
              isFreePreview: m === 0 && l === 0,
            })),
          })),
        },
      },
      { upsert: true },
    );
  }
  return academyCourses.length;
}

// Run directly: `npm run seed:catalogue`.
if (process.argv[1]?.endsWith('seed-catalogue.ts')) {
  await connectDatabase(env.MONGODB_URI);
  try {
    process.stdout.write(`Catalogue seeded: ${await seedCatalogue()} courses.\n`);
  } finally {
    await disconnectDatabase();
  }
}

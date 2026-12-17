/**
 * Sample work for an administrator on the in-memory test server: an admin account, people waiting
 * to teach and a course waiting for review. Never used against a real database.
 */
import type { Types } from 'mongoose';

import { Course } from '../src/modules/catalog/course.model.js';
import { Track } from '../src/modules/catalog/track.model.js';
import { InstructorApplication } from '../src/modules/instructors/instructorApplication.model.js';
import { User } from '../src/modules/users/user.model.js';

export async function seedAdmin(passwordHash: string, instructorId: Types.ObjectId) {
  await User.create({
    email: 'admin@example.com',
    name: 'Site Admin',
    role: 'ADMIN',
    emailVerifiedAt: new Date(),
    passwordHash,
  });

  const applicants = [
    ['Fatima A.', 'UI/UX design'],
    ['Kunle O.', 'Node.js and APIs'],
    ['Grace N.', 'Python and data'],
  ] as const;
  for (const [i, [name, topic]] of applicants.entries()) {
    const user = await User.create({
      name,
      email: `applicant${i}@example.com`,
      emailVerifiedAt: new Date(),
    });
    await InstructorApplication.create({
      userId: user._id,
      headline: `${topic} practitioner`,
      bio: 'Six years building products for Nigerian and international teams.',
      portfolioUrl: 'https://example.com/portfolio',
      topics: [topic],
      courseIdea: `A project-based introduction to ${topic.toLowerCase()} with weekly reviews.`,
      sampleVideoUrl: 'https://example.com/sample-video',
      bank: { code: '058', name: 'Guaranty Trust Bank', last4: '6789', accountName: name },
    });
  }

  const track = await Track.findOne();
  if (!track) throw new Error('Seed the catalogue first');
  await Course.create({
    slug: 'accessible-interfaces',
    title: 'Accessible Interfaces in Practice',
    summary: 'Build interfaces that everyone can use, with keyboard and screen reader.',
    description: 'A hands-on course on semantics, focus management, contrast and testing.',
    level: 'INTERMEDIATE',
    format: 'SELF_PACED',
    status: 'IN_REVIEW',
    price: { ngn: 4_500_000 },
    trackId: track._id,
    trackName: track.name,
    instructorId,
    modules: [
      {
        title: 'Foundations',
        order: 1,
        lessons: [{ title: 'Why accessibility matters', type: 'VIDEO', order: 1 }],
      },
    ],
  });
}

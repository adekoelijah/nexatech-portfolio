/**
 * Sample teaching activity for the in-memory test server: courses owned by one instructor, with
 * learners, work to grade, reviews and paid sales. Never used against a real database.
 */
import mongoose, { type Types } from 'mongoose';

import { Payment } from '../src/modules/billing/payment.model.js';
import { Course } from '../src/modules/catalog/course.model.js';
import { Review } from '../src/modules/catalog/review.model.js';
import { Enrollment } from '../src/modules/learning/enrollment.model.js';
import { Submission } from '../src/modules/learning/submission.model.js';
import { User } from '../src/modules/users/user.model.js';

const DAY = 24 * 60 * 60 * 1000;

export async function seedStudio(instructorId: Types.ObjectId): Promise<void> {
  const slugs = ['frontend-development-with-react', 'git-and-github-for-beginners'];
  await Course.updateMany(
    { slug: mongoose.trusted({ $in: slugs }) },
    { $set: { instructorId, ownedByPlatform: false } },
  );
  const [react] = await Course.find({ slug: slugs[0] });
  if (!react) throw new Error('Seed the catalogue first');
  const assignment = react.modules
    .flatMap((m) => [...m.lessons])
    .find((l) => l.type === 'ASSIGNMENT');

  const names = ['Tunde Bakare', 'Chioma Eze', 'Musa Kabir'];
  const buyers: Types.ObjectId[] = [];
  for (const [i, name] of names.entries()) {
    const user = await User.create({
      name,
      email: `sample${i}@example.com`,
      emailVerifiedAt: new Date(),
    });
    buyers.push(user._id);
    await Enrollment.create({
      userId: user._id,
      courseId: react._id,
      status: i === 2 ? 'COMPLETED' : 'ACTIVE',
      progress: { percent: [42, 67, 100][i] },
    });
    await Review.create({
      userId: user._id,
      courseId: react._id,
      rating: [5, 4, 5][i],
      comment: 'Clear and practical.',
    });
    if (assignment) {
      await Submission.create({
        userId: user._id,
        courseId: react._id,
        lessonId: assignment._id,
        instructorId,
        repoUrl: 'https://github.com/example/signup-form',
      });
    }
  }

  const shares = [120, 190, 170, 260, 300, 380];
  const now = new Date();
  for (const [i, thousands] of shares.entries()) {
    // The middle of each of the last six months.
    const paidAt =
      i === shares.length - 1
        ? new Date(now.getTime() - DAY / 24)
        : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 15));
    const share = thousands * 100_000;
    await Payment.create({
      reference: `SAMPLE-${i}`,
      userId: buyers[i % buyers.length],
      courseId: react._id,
      provider: 'PAYSTACK',
      amount: (share / 8) * 10,
      currency: 'NGN',
      status: 'PAID',
      paidAt,
      split: { instructorId, subaccount: 'ACCT_sample', commissionBps: 2000 },
      ledger: [
        { type: 'PLATFORM_COMMISSION', amount: share / 4, party: 'platform' },
        { type: 'INSTRUCTOR_SHARE', amount: share, party: instructorId.toString() },
      ],
    });
  }
}

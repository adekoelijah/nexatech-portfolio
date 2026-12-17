/** Account changes only administrators can make. */
import type { Role } from '@nexatech/shared';
import mongoose, { type Types } from 'mongoose';

import { User } from './user.model.js';

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A literal, case-insensitive "contains" on name or email. */
function matching(q: string) {
  const pattern = new RegExp(escape(q), 'i');
  return [{ name: pattern }, { email: pattern }];
}

export async function searchUsers(input: {
  q: string;
  role?: Role;
  page: number;
  pageSize: number;
}) {
  const filter = {
    deletedAt: null,
    ...(input.role && { role: input.role }),
    ...(input.q && { $or: matching(input.q) }),
  };
  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((input.page - 1) * input.pageSize)
      .limit(input.pageSize)
      .select('name email role emailVerifiedAt suspendedAt createdAt')
      .lean(),
    User.countDocuments(filter),
  ]);
  return { users, total };
}

export async function findUserIdsMatching(q: string): Promise<Types.ObjectId[]> {
  const users = await User.find({ $or: matching(q) })
    .limit(200)
    .select('_id')
    .lean();
  return users.map((user) => user._id);
}

/** Includes suspended accounts, which the ordinary lookups leave out. */
export function findUserForAdmin(id: string) {
  return User.findOne({ _id: id, deletedAt: null })
    .select('name email role emailVerifiedAt suspendedAt instructor')
    .lean();
}

/** Administrators are managed from the server, never from the web. */
export async function setSuspended(id: string, reason: string | null): Promise<boolean> {
  const result = await User.updateOne(
    {
      _id: id,
      deletedAt: null,
      role: mongoose.trusted({ $ne: 'ADMIN' }),
      suspendedAt: reason === null ? mongoose.trusted({ $ne: null }) : null,
    },
    reason === null
      ? { $unset: { suspendedAt: 1, suspendedReason: 1 } }
      : { $set: { suspendedAt: new Date(), suspendedReason: reason } },
  );
  return result.modifiedCount === 1;
}

export async function makeInstructor(
  id: string,
  profile: {
    headline: string;
    bio: string;
    commissionBps: number;
    paystackSubaccount?: string;
  },
): Promise<boolean> {
  const result = await User.updateOne(
    { _id: id, role: 'LEARNER', deletedAt: null, suspendedAt: null },
    { $set: { role: 'INSTRUCTOR', instructor: { ...profile, approvedAt: new Date() } } },
  );
  return result.modifiedCount === 1;
}

export function countNewLearners(from: Date | null, to: Date) {
  return User.countDocuments({
    role: 'LEARNER',
    deletedAt: null,
    createdAt: mongoose.trusted({ ...(from && { $gte: from }), $lt: to }),
  });
}

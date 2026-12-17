/** Composes the admin screens and actions from each module's public functions. */
import {
  formatMoney,
  type AdminApplication,
  type AdminPayment,
  type AdminPeriod,
  type ApplicationStatus,
  type ManualPaymentInput,
  type PaymentStatus,
  type Role,
} from '@nexatech/shared';
import type { Request } from 'express';

import { env } from '../../config/env.js';
import { accountDecisionMail } from '../../emails/index.js';
import { AppError, forbidden } from '../../lib/errors.js';
import { trySendMail } from '../../lib/mailer.js';
import { createSubaccount, isPaystackConfigured } from '../../lib/paystack.js';
import { isAuditIntact, readAudit, recordAudit } from '../audit/index.js';
import { endAllSessions } from '../auth/index.js';
import {
  createManualPayment,
  discardPayment,
  findPayments,
  refundPayment,
  sumSales,
} from '../billing/index.js';
import {
  countCoursesInReview,
  findCoursesForReview,
  findCourseTitles,
  findSaleTerms,
  findSellableCourses,
  publishCourse,
  returnCourse,
} from '../catalog/index.js';
import { revokeCertificate } from '../certificates/index.js';
import {
  claimApplication,
  countPendingApplications,
  findApplication,
  findApplications,
  releaseApplication,
} from '../instructors/index.js';
import { activateEnrollment, notifyUsers, refundEnrollment } from '../learning/index.js';
import {
  countNewLearners,
  findActiveByEmail,
  findNamesByIds,
  findUserForAdmin,
  findUserIdsMatching,
  makeInstructor,
  searchUsers,
  setSuspended,
} from '../users/index.js';

const KOBO = 100;
const PAGE_SIZE = 20;
const WAT_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const webUrl = (path: string) => `${env.WEB_ORIGIN.replace(/\/$/, '')}${path}`;
const conflict = (message: string) => new AppError(409, 'CONFLICT', message);

/** Month boundaries are midnight in West Africa Time. */
function periodRange(period: AdminPeriod, now = new Date()): [Date | null, Date] {
  const local = new Date(now.getTime() + WAT_MS);
  const monthStart = (offset: number) =>
    new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + offset, 1) - WAT_MS);
  const end = new Date(now.getTime() + 1000);
  if (period === 'this-month') return [monthStart(0), end];
  if (period === 'last-month') return [monthStart(-1), monthStart(0)];
  if (period === 'last-90-days') return [new Date(now.getTime() - 90 * DAY_MS), end];
  return [null, end];
}

async function toApplications(
  records: Awaited<ReturnType<typeof findApplications>>,
): Promise<AdminApplication[]> {
  const users = await Promise.all(records.map((r) => findUserForAdmin(r.userId.toString())));
  return records.map((record, i) => ({
    id: record._id.toString(),
    name: users[i]?.name ?? 'Deleted account',
    email: users[i]?.email ?? '',
    headline: record.headline,
    bio: record.bio,
    topics: record.topics,
    courseIdea: record.courseIdea,
    portfolioUrl: record.portfolioUrl,
    sampleVideoUrl: record.sampleVideoUrl,
    bankName: record.bank.name,
    bankLast4: record.bank.last4,
    accountName: record.bank.accountName,
    status: record.status,
    appliedAt: (record as unknown as { createdAt: Date }).createdAt.toISOString(),
  }));
}

async function toPayments(
  records: Awaited<ReturnType<typeof findPayments>>['payments'],
): Promise<AdminPayment[]> {
  const [names, titles] = await Promise.all([
    findNamesByIds(records.map((p) => p.userId)),
    findCourseTitles(records.map((p) => p.courseId)),
  ]);
  return records.map((payment) => {
    const ledgerShare = payment.ledger
      .filter((entry) => entry.type === 'PLATFORM_COMMISSION')
      .reduce((sum, entry) => sum + entry.amount, 0);
    const commissionBps = payment.split?.commissionBps;
    const share = payment.ledger.length
      ? ledgerShare
      : Math.round((payment.amount * (commissionBps ?? 10_000)) / 10_000);
    return {
      id: payment._id.toString(),
      reference: payment.reference,
      learner: names.get(payment.userId.toString()) ?? 'Deleted account',
      course: titles.get(payment.courseId.toString()) ?? 'Removed course',
      provider: payment.provider,
      status: payment.status,
      currency: payment.currency,
      amount: payment.amount / KOBO,
      platformShare: share / KOBO,
      sharePercent: payment.amount ? Math.round((share / payment.amount) * 100) : 0,
      split: Boolean(payment.split?.subaccount),
      payoutDue: payment.provider === 'MANUAL' && Boolean(payment.split),
      createdAt: (payment as unknown as { createdAt: Date }).createdAt.toISOString(),
    };
  });
}

export async function getOverview(period: AdminPeriod) {
  const [from, to] = periodRange(period);
  const [sales, newLearners, pendingApprovals, coursesInReview, applications, recent] =
    await Promise.all([
      sumSales(from, to),
      countNewLearners(from, to),
      countPendingApplications(),
      countCoursesInReview(),
      findApplications('PENDING', 5),
      findPayments({ page: 1, pageSize: 5 }),
    ]);
  return {
    grossSales: sales.gross / KOBO,
    commission: sales.commission / KOBO,
    commissionPercent: env.PLATFORM_COMMISSION_BPS / 100,
    newLearners,
    pendingApprovals,
    coursesInReview,
    applications: await toApplications(applications),
    paystack: isPaystackConfigured(),
    payments: await toPayments(recent.payments),
  };
}

export async function getApplications(status: ApplicationStatus) {
  return {
    applications: await toApplications(await findApplications(status)),
    paystack: isPaystackConfigured(),
    commissionPercent: env.PLATFORM_COMMISSION_BPS / 100,
  };
}

export async function approveApplication(
  req: Request,
  adminId: string,
  id: string,
  accountNumber: string | undefined,
): Promise<void> {
  const application = await findApplication(id);
  const applicantId = application.userId.toString();
  if (applicantId === adminId) throw forbidden('You cannot approve your own application');

  const paystack = isPaystackConfigured();
  if (paystack && accountNumber?.slice(-4) !== application.bank.last4) {
    const message = `Enter the account number ending ${application.bank.last4}`;
    throw new AppError(400, 'VALIDATION_ERROR', message, { accountNumber: message });
  }
  const user = await findUserForAdmin(applicantId);
  if (!user || user.role !== 'LEARNER' || user.suspendedAt) {
    throw conflict('This account can no longer become an instructor');
  }

  await claimApplication(id, adminId, 'APPROVED');
  try {
    const subaccount =
      paystack && accountNumber
        ? await createSubaccount({
            businessName: application.bank.accountName,
            bankCode: application.bank.code,
            accountNumber,
            commissionBps: env.PLATFORM_COMMISSION_BPS,
          })
        : undefined;
    const promoted = await makeInstructor(applicantId, {
      headline: application.headline,
      bio: application.bio,
      commissionBps: env.PLATFORM_COMMISSION_BPS,
      ...(subaccount && { paystackSubaccount: subaccount }),
    });
    if (!promoted) throw conflict('This account can no longer become an instructor');
  } catch (error) {
    await releaseApplication(id);
    throw error;
  }

  await recordAudit(req, adminId, {
    action: 'instructor.approve',
    targetKind: 'User',
    targetId: applicantId,
    detail: `Approved ${user.email}${paystack ? ' and created a payout subaccount' : ' without a payout subaccount'}`,
  });
  await notifyUsers([application.userId], {
    type: 'APPLICATION_APPROVED',
    title: 'You are approved to teach on NexaTech',
    link: '/instructor',
  });
  await trySendMail(
    accountDecisionMail(user.email, {
      subject: 'You are approved to teach on NexaTech',
      heading: 'Welcome to the teaching team',
      message: 'Your application was approved. Your instructor studio is ready.',
      actionLabel: 'Open the studio',
      url: webUrl('/instructor'),
    }),
  );
}

export async function declineApplication(
  req: Request,
  adminId: string,
  id: string,
  reason: string,
): Promise<void> {
  const application = await findApplication(id);
  await claimApplication(id, adminId, 'DECLINED');
  const user = await findUserForAdmin(application.userId.toString());
  await recordAudit(req, adminId, {
    action: 'instructor.decline',
    targetKind: 'User',
    targetId: application.userId.toString(),
    detail: `Declined ${user?.email ?? 'a deleted account'}: ${reason}`,
  });
  if (!user) return;
  await trySendMail(
    accountDecisionMail(user.email, {
      subject: 'About your application to teach on NexaTech',
      heading: 'We cannot approve your application yet',
      message: reason,
      actionLabel: 'Browse courses',
      url: webUrl('/courses'),
    }),
  );
}

export async function getCoursesForReview() {
  const courses = await findCoursesForReview();
  const names = await findNamesByIds(courses.map((c) => c.instructorId));
  return courses.map((course) => ({
    id: course._id.toString(),
    title: course.title,
    summary: course.summary,
    description: course.description,
    instructor: names.get(course.instructorId.toString()) ?? 'Deleted account',
    status: course.status,
    priceNgn: (course.price?.ngn ?? 0) / KOBO,
    modules: course.modules.map((module) => ({
      title: module.title,
      lessons: module.lessons.map((lesson) => lesson.title),
    })),
    updatedAt: (course as unknown as { updatedAt: Date }).updatedAt.toISOString(),
  }));
}

export async function approveCourse(req: Request, adminId: string, id: string): Promise<void> {
  const course = await publishCourse(id);
  await recordAudit(req, adminId, {
    action: 'course.publish',
    targetKind: 'Course',
    targetId: id,
    detail: `Published “${course.title}”`,
  });
  await notifyUsers([course.instructorId], {
    type: 'COURSE_PUBLISHED',
    title: `“${course.title}” is now live`,
    link: `/instructor/courses/${id}`,
  });
}

export async function sendCourseBack(
  req: Request,
  adminId: string,
  id: string,
  reason: string,
): Promise<void> {
  const course = await returnCourse(id);
  await recordAudit(req, adminId, {
    action: 'course.return',
    targetKind: 'Course',
    targetId: id,
    detail: `Returned “${course.title}”: ${reason}`,
  });
  await notifyUsers([course.instructorId], {
    type: 'COURSE_RETURNED',
    title: `“${course.title}” needs changes: ${reason}`,
    link: `/instructor/courses/${id}`,
  });
}

export async function getUsers(input: { q: string; role?: Role; page: number }) {
  const { users, total } = await searchUsers({ ...input, pageSize: PAGE_SIZE });
  return {
    total,
    pageSize: PAGE_SIZE,
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      verified: Boolean(user.emailVerifiedAt),
      suspended: Boolean(user.suspendedAt),
      joinedAt: (user as unknown as { createdAt: Date }).createdAt.toISOString(),
    })),
  };
}

async function requireManageable(adminId: string, userId: string) {
  if (adminId === userId) throw forbidden('You cannot change your own account here');
  const user = await findUserForAdmin(userId);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'Account not found');
  if (user.role === 'ADMIN') throw forbidden('Administrators are managed from the server');
  return user;
}

export async function suspendUser(
  req: Request,
  adminId: string,
  userId: string,
  reason: string,
): Promise<void> {
  const user = await requireManageable(adminId, userId);
  if (!(await setSuspended(userId, reason))) throw conflict('This account is already suspended');
  await endAllSessions(userId);
  await recordAudit(req, adminId, {
    action: 'user.suspend',
    targetKind: 'User',
    targetId: userId,
    detail: `Suspended ${user.email}: ${reason}`,
  });
}

export async function reinstateUser(req: Request, adminId: string, userId: string): Promise<void> {
  const user = await requireManageable(adminId, userId);
  if (!(await setSuspended(userId, null))) throw conflict('This account is not suspended');
  await recordAudit(req, adminId, {
    action: 'user.reinstate',
    targetKind: 'User',
    targetId: userId,
    detail: `Reinstated ${user.email}`,
  });
}

export async function getPayments(input: { q: string; status?: PaymentStatus; page: number }) {
  const { payments, total } = await findPayments({
    ...input,
    userIds: input.q ? await findUserIdsMatching(input.q) : [],
    pageSize: PAGE_SIZE,
  });
  return { total, pageSize: PAGE_SIZE, payments: await toPayments(payments) };
}

export async function getSellableCourses() {
  const courses = await findSellableCourses();
  return courses.map((c) => ({
    id: c._id.toString(),
    title: c.title,
    priceNgn: (c.price?.ngn ?? 0) / KOBO,
  }));
}

export async function recordTransfer(
  req: Request,
  adminId: string,
  input: ManualPaymentInput,
): Promise<void> {
  const learner = await findActiveByEmail(input.email);
  if (!learner) {
    throw new AppError(400, 'VALIDATION_ERROR', 'No account uses that email', {
      email: 'No account uses that email',
    });
  }
  if (learner._id.toString() === adminId) {
    throw forbidden('Ask another administrator to record a payment for your own account');
  }
  const course = await findSaleTerms(input.courseId);
  if (!course?.price?.ngn) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose a paid course', {
      courseId: 'Choose a paid course',
    });
  }
  // The price is the server's. A different amount is refused, not quietly accepted.
  if (input.amountNgn * KOBO !== course.price.ngn) {
    const message = `The course costs ${formatMoney(course.price.ngn, 'NGN')}`;
    throw new AppError(400, 'VALIDATION_ERROR', message, { amountNgn: message });
  }

  const instructor = course.ownedByPlatform
    ? null
    : await findUserForAdmin(course.instructorId.toString());
  const paymentId = await createManualPayment({
    bankReference: input.bankReference,
    userId: learner._id,
    courseId: course._id,
    amount: course.price.ngn,
    ...(instructor && {
      instructor: {
        id: instructor._id,
        commissionBps: instructor.instructor?.commissionBps ?? env.PLATFORM_COMMISSION_BPS,
      },
    }),
  });
  try {
    await activateEnrollment(learner._id, course._id, paymentId);
  } catch (error) {
    await discardPayment(paymentId);
    throw error;
  }
  await recordAudit(req, adminId, {
    action: 'payment.record',
    targetKind: 'Payment',
    targetId: paymentId.toString(),
    detail: `Recorded ${formatMoney(course.price.ngn, 'NGN')} from ${learner.email} for “${course.title}”, bank reference ${input.bankReference}`,
  });
  await notifyUsers([learner._id], {
    type: 'ENROLLMENT_ACTIVE',
    title: `You are enrolled in “${course.title}”`,
    link: '/my-courses',
  });
}

export async function refund(
  req: Request,
  adminId: string,
  paymentId: string,
  reason: string,
): Promise<void> {
  const result = await refundPayment(paymentId);
  await refundEnrollment(result.paymentId);
  await revokeCertificate(result.userId, result.courseId);
  await recordAudit(req, adminId, {
    action: 'payment.refund',
    targetKind: 'Payment',
    targetId: paymentId,
    detail: `Refunded ${result.total} (${result.reference})${result.providerRefunded ? ' through Paystack' : ', money returned by hand'}: ${reason}`,
  });
}

export async function getAuditPage(page: number) {
  const [{ entries, total }, intact] = await Promise.all([
    readAudit(page, PAGE_SIZE),
    isAuditIntact(),
  ]);
  const names = await findNamesByIds(entries.map((e) => e.actorId));
  return {
    total,
    pageSize: PAGE_SIZE,
    intact,
    entries: entries.map((entry) => ({
      seq: entry.seq,
      actor: names.get(entry.actorId.toString()) ?? 'Deleted account',
      action: entry.action,
      detail: entry.detail ?? '',
      ip: entry.ip ?? '',
      at: entry.at.toISOString(),
    })),
  };
}

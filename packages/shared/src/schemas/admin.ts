import { z } from 'zod';

import {
  APPLICATION_STATUSES,
  COURSE_STATUSES,
  PAYMENT_PROVIDERS,
  PAYMENT_STATUSES,
  ROLES,
} from '../enums.js';

const id = z.string().regex(/^[a-f0-9]{24}$/, 'Invalid id');
const reason = z.string().trim().min(10, 'Give a reason (10+ characters)').max(500);

/* Inputs. Strict, so an unexpected field is refused rather than ignored. */
export const totpCodeSchema = z.strictObject({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code'),
});
export const verifyMfaSchema = z.strictObject({
  /** A 6-digit code, or one of the recovery codes. */
  code: z.string().trim().min(6, 'Enter your code').max(20),
});
export const enrolMfaSchema = z.strictObject({ password: z.string().max(200).optional() });
export const approveApplicationSchema = z.strictObject({
  accountNumber: z
    .string()
    .regex(/^\d{10}$/, 'Account numbers have 10 digits')
    .optional(),
});
export const reasonSchema = z.strictObject({ reason });
export const manualPaymentSchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter the learner’s email')),
  courseId: id,
  amountNgn: z.number().int('Whole naira only').positive('Enter the amount received'),
  bankReference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9/-]{4,40}$/, 'Use the bank’s reference: 4–40 letters, numbers, / or -'),
});
export type ManualPaymentInput = z.infer<typeof manualPaymentSchema>;

export const ADMIN_PERIODS = ['this-month', 'last-month', 'last-90-days', 'all-time'] as const;
export type AdminPeriod = (typeof ADMIN_PERIODS)[number];
export const periodQuerySchema = z.strictObject({
  period: z.enum(ADMIN_PERIODS).default('this-month'),
});
const page = z.coerce.number().int().min(1).max(10_000).default(1);
export const userQuerySchema = z.strictObject({
  q: z.string().trim().max(80).default(''),
  role: z.enum(ROLES).optional(),
  page,
});
export const paymentQuerySchema = z.strictObject({
  q: z.string().trim().max(60).default(''),
  status: z.enum(PAYMENT_STATUSES).optional(),
  page,
});
export const pageQuerySchema = z.strictObject({ page });

/* Responses. */
export const mfaStatusSchema = z.object({
  enrolled: z.boolean(),
  verified: z.boolean(),
  hasPassword: z.boolean(),
});
export const mfaSetupSchema = z.object({ secret: z.string(), otpauthUrl: z.string() });
export const recoveryCodesSchema = z.object({ recoveryCodes: z.array(z.string()) });

export const adminApplicationSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  headline: z.string(),
  bio: z.string(),
  topics: z.array(z.string()),
  courseIdea: z.string(),
  portfolioUrl: z.string(),
  sampleVideoUrl: z.string(),
  bankName: z.string(),
  bankLast4: z.string(),
  accountName: z.string(),
  status: z.enum(APPLICATION_STATUSES),
  appliedAt: z.iso.datetime(),
});
export type AdminApplication = z.infer<typeof adminApplicationSchema>;
export const adminApplicationsSchema = z.object({
  applications: z.array(adminApplicationSchema),
  /** Whether approving also creates the Paystack subaccount. */
  paystack: z.boolean(),
  commissionPercent: z.number(),
});

export const adminPaymentSchema = z.object({
  id: z.string(),
  reference: z.string(),
  learner: z.string(),
  course: z.string(),
  provider: z.enum(PAYMENT_PROVIDERS),
  status: z.enum(PAYMENT_STATUSES),
  currency: z.string(),
  amount: z.number(),
  platformShare: z.number(),
  sharePercent: z.number(),
  /** Paid to an instructor course by Paystack split. */
  split: z.boolean(),
  /** The platform received all the money and still owes the instructor their share. */
  payoutDue: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type AdminPayment = z.infer<typeof adminPaymentSchema>;
export const adminPaymentsSchema = z.object({
  payments: z.array(adminPaymentSchema),
  total: z.number(),
  pageSize: z.number(),
});

export const adminOverviewSchema = z.object({
  grossSales: z.number(),
  commission: z.number(),
  commissionPercent: z.number(),
  newLearners: z.number(),
  pendingApprovals: z.number(),
  coursesInReview: z.number(),
  applications: z.array(adminApplicationSchema),
  paystack: z.boolean(),
  payments: z.array(adminPaymentSchema),
});

export const adminCourseSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  description: z.string(),
  instructor: z.string(),
  status: z.enum(COURSE_STATUSES),
  priceNgn: z.number(),
  modules: z.array(z.object({ title: z.string(), lessons: z.array(z.string()) })),
  updatedAt: z.iso.datetime(),
});
export type AdminCourse = z.infer<typeof adminCourseSchema>;
export const adminCoursesSchema = z.array(adminCourseSchema);

export const adminUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(ROLES),
  verified: z.boolean(),
  suspended: z.boolean(),
  joinedAt: z.iso.datetime(),
});
export type AdminUser = z.infer<typeof adminUserSchema>;
export const adminUsersSchema = z.object({
  users: z.array(adminUserSchema),
  total: z.number(),
  pageSize: z.number(),
});

export const auditPageSchema = z.object({
  entries: z.array(
    z.object({
      seq: z.number(),
      actor: z.string(),
      action: z.string(),
      detail: z.string(),
      ip: z.string(),
      at: z.iso.datetime(),
    }),
  ),
  total: z.number(),
  pageSize: z.number(),
  /** False when a stored entry has been altered or removed. */
  intact: z.boolean(),
});
export const adminSessionsSchema = z.array(
  z.object({
    id: z.string(),
    device: z.string(),
    ip: z.string(),
    lastSeenAt: z.iso.datetime(),
    current: z.boolean(),
  }),
);
export const courseOptionsSchema = z.array(
  z.object({ id: z.string(), title: z.string(), priceNgn: z.number() }),
);

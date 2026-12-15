/** Single definition of every closed set of values used by the API, database and web app. */

export const ROLES = ['LEARNER', 'INSTRUCTOR', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const SIGNUP_INTENTS = ['learn', 'teach'] as const;
export type SignupIntent = (typeof SIGNUP_INTENTS)[number];

export const OAUTH_PROVIDERS = ['google', 'github'] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

export const AUTH_TOKEN_PURPOSES = ['VERIFY_EMAIL', 'RESET_PASSWORD', 'MAGIC_LINK'] as const;
export type AuthTokenPurpose = (typeof AUTH_TOKEN_PURPOSES)[number];

export const APPLICATION_STATUSES = ['PENDING', 'APPROVED', 'DECLINED'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const COURSE_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;
export type CourseLevel = (typeof COURSE_LEVELS)[number];

export const COURSE_FORMATS = ['LIVE_COHORT', 'SELF_PACED'] as const;
export type CourseFormat = (typeof COURSE_FORMATS)[number];

export const COURSE_STATUSES = ['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED'] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];

export const LESSON_TYPES = ['VIDEO', 'TEXT', 'QUIZ', 'ASSIGNMENT', 'LIVE', 'REPLAY'] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

export const RESOURCE_KINDS = ['LINK', 'FILE', 'REPO'] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export const COHORT_STATUSES = ['OPEN', 'RUNNING', 'COMPLETED', 'CANCELLED'] as const;
export type CohortStatus = (typeof COHORT_STATUSES)[number];

export const ENROLLMENT_STATUSES = [
  'PENDING',
  'ACTIVE',
  'COMPLETED',
  'REFUNDED',
  'CANCELLED',
] as const;
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];

export const SUBMISSION_STATUSES = ['SUBMITTED', 'PASSED', 'NEEDS_WORK'] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const LIVE_SESSION_STATUSES = ['SCHEDULED', 'LIVE', 'ENDED', 'CANCELLED'] as const;
export type LiveSessionStatus = (typeof LIVE_SESSION_STATUSES)[number];

export const PAYMENT_PROVIDERS = ['PAYSTACK', 'STRIPE', 'MANUAL'] as const;
export type PaymentProviderName = (typeof PAYMENT_PROVIDERS)[number];

export const CURRENCIES = ['NGN', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const LEDGER_TYPES = [
  'GROSS',
  'PROVIDER_FEE',
  'PLATFORM_COMMISSION',
  'INSTRUCTOR_SHARE',
  'REFUND',
] as const;
export type LedgerType = (typeof LEDGER_TYPES)[number];

export const PAYOUT_STATUSES = ['PENDING', 'SETTLED', 'FAILED'] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export const CONTACT_KINDS = ['WEB_APP', 'WEBSITE', 'TRAINING', 'COURSE'] as const;
export type ContactKind = (typeof CONTACT_KINDS)[number];

/** What the contact form shows for each kind. */
export const CONTACT_KIND_LABELS: Record<ContactKind, string> = {
  WEB_APP: 'Web app',
  WEBSITE: 'Website',
  TRAINING: 'Team training',
  COURSE: 'Course question',
};

/** Registry of every model, for index syncing and tests. Services import only their own module. */
import { AuditLog } from './modules/audit/auditLog.model.js';
import { AdminMfa } from './modules/auth/adminMfa.model.js';
import { AdminSession } from './modules/auth/adminSession.model.js';
import { AuthToken } from './modules/auth/authToken.model.js';
import { RefreshToken } from './modules/auth/refreshToken.model.js';
import { Coupon } from './modules/billing/coupon.model.js';
import { Payment } from './modules/billing/payment.model.js';
import { Payout } from './modules/billing/payout.model.js';
import { WebhookEvent } from './modules/billing/webhookEvent.model.js';
import { Cohort } from './modules/catalog/cohort.model.js';
import { Course } from './modules/catalog/course.model.js';
import { Review } from './modules/catalog/review.model.js';
import { Track } from './modules/catalog/track.model.js';
import { Certificate } from './modules/certificates/certificate.model.js';
import { Counter } from './modules/certificates/counter.model.js';
import { InstructorApplication } from './modules/instructors/instructorApplication.model.js';
import { Enrollment } from './modules/learning/enrollment.model.js';
import { LessonContent } from './modules/learning/lessonContent.model.js';
import { Note } from './modules/learning/note.model.js';
import { Notification } from './modules/learning/notification.model.js';
import { Submission } from './modules/learning/submission.model.js';
import { Attendance } from './modules/live/attendance.model.js';
import { LiveSession } from './modules/live/liveSession.model.js';
import { ContactMessage } from './modules/portfolio/contactMessage.model.js';
import { User } from './modules/users/user.model.js';

export const models = [
  AdminMfa,
  AdminSession,
  Attendance,
  AuditLog,
  AuthToken,
  Certificate,
  Cohort,
  ContactMessage,
  Counter,
  Coupon,
  Course,
  Enrollment,
  InstructorApplication,
  LessonContent,
  LiveSession,
  Note,
  Notification,
  Payment,
  Payout,
  RefreshToken,
  Review,
  Submission,
  Track,
  User,
  WebhookEvent,
];

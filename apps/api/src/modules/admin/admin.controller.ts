import {
  approveApplicationSchema,
  enrolMfaSchema,
  manualPaymentSchema,
  pageQuerySchema,
  paymentQuerySchema,
  periodQuerySchema,
  reasonSchema,
  totpCodeSchema,
  userQuerySchema,
  verifyMfaSchema,
} from '@nexatech/shared';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';

import { AppError } from '../../lib/errors.js';
import { sendData } from '../../lib/http.js';
import { currentUser } from '../../middleware/authenticate.js';
import { adminSessionId } from '../../middleware/requireAdmin.js';
import { validate } from '../../middleware/validate.js';
import { recordAudit } from '../audit/index.js';
import {
  ADMIN_COOKIE,
  beginEnrolment,
  confirmEnrolment,
  findAdminSession,
  listAdminSessions,
  mfaState,
  regenerateRecoveryCodes,
  revokeAdminSessions,
  setAdminCookie,
  stepUp,
  verifySecondFactor,
} from '../auth/index.js';
import * as admin from './admin.service.js';

const adminId = (req: Request) => currentUser(req).id;
const userAgent = (req: Request) => req.get('user-agent')?.slice(0, 300) ?? '';
const device = (req: Request) => ({ userAgent: userAgent(req), ip: req.ip });

function idOf(req: Request): string {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'NOT_FOUND', 'Not found');
  return id;
}

const audit = (req: Request, action: string, detail: string) =>
  recordAudit(req, adminId(req), { action, detail, targetKind: 'User', targetId: adminId(req) });

export async function securityStatus(req: Request, res: Response): Promise<void> {
  const token: unknown = req.cookies?.[ADMIN_COOKIE];
  const [state, session] = await Promise.all([
    mfaState(adminId(req)),
    typeof token === 'string' ? findAdminSession(token, adminId(req), userAgent(req)) : null,
  ]);
  sendData(res, { ...state, verified: Boolean(session) });
}

export async function enrol(req: Request, res: Response): Promise<void> {
  const { password } = validate(enrolMfaSchema, req.body);
  sendData(res, await beginEnrolment(adminId(req), password));
}

export async function confirm(req: Request, res: Response): Promise<void> {
  const { code } = validate(totpCodeSchema, req.body);
  const { recoveryCodes, token } = await confirmEnrolment(adminId(req), code, device(req));
  setAdminCookie(res, token);
  await audit(req, 'security.mfa-enabled', 'Set up two-step sign-in');
  sendData(res, { recoveryCodes });
}

export async function verify(req: Request, res: Response): Promise<void> {
  const { code } = validate(verifyMfaSchema, req.body);
  try {
    const { token, usedRecovery } = await verifySecondFactor(adminId(req), code, device(req));
    setAdminCookie(res, token);
    await audit(
      req,
      'security.sign-in',
      usedRecovery ? 'Signed in with a recovery code' : 'Signed in to the admin area',
    );
  } catch (error) {
    if (error instanceof AppError && ['VALIDATION_ERROR', 'RATE_LIMITED'].includes(error.code)) {
      await audit(req, 'security.sign-in-failed', error.message);
    }
    throw error;
  }
  sendData(res, null);
}

export async function confirmAction(req: Request, res: Response): Promise<void> {
  const { code } = validate(totpCodeSchema, req.body);
  await stepUp(adminId(req), adminSessionId(res), code);
  sendData(res, null);
}

export async function sessions(req: Request, res: Response): Promise<void> {
  const current = adminSessionId(res);
  const list = await listAdminSessions(adminId(req));
  sendData(
    res,
    list.map((session) => ({
      id: session._id.toString(),
      device: session.userAgent || 'Unknown device',
      ip: session.ip ?? '',
      lastSeenAt: session.lastSeenAt.toISOString(),
      current: session._id.toString() === current,
    })),
  );
}

export async function endSession(req: Request, res: Response): Promise<void> {
  await revokeAdminSessions(adminId(req), idOf(req));
  await audit(req, 'security.session-ended', 'Ended an admin session');
  sendData(res, null);
}

export async function newRecoveryCodes(req: Request, res: Response): Promise<void> {
  const recoveryCodes = await regenerateRecoveryCodes(adminId(req));
  await audit(req, 'security.recovery-codes', 'Replaced the recovery codes');
  sendData(res, { recoveryCodes });
}

export async function overview(req: Request, res: Response): Promise<void> {
  const { period } = validate(periodQuerySchema, req.query);
  sendData(res, await admin.getOverview(period));
}

export async function applications(_req: Request, res: Response): Promise<void> {
  sendData(res, await admin.getApplications('PENDING'));
}

export async function approveApplication(req: Request, res: Response): Promise<void> {
  const { accountNumber } = validate(approveApplicationSchema, req.body);
  await admin.approveApplication(req, adminId(req), idOf(req), accountNumber);
  sendData(res, null);
}

export async function declineApplication(req: Request, res: Response): Promise<void> {
  const { reason } = validate(reasonSchema, req.body);
  await admin.declineApplication(req, adminId(req), idOf(req), reason);
  sendData(res, null);
}

export async function courses(_req: Request, res: Response): Promise<void> {
  sendData(res, await admin.getCoursesForReview());
}

export async function publishCourse(req: Request, res: Response): Promise<void> {
  await admin.approveCourse(req, adminId(req), idOf(req));
  sendData(res, null);
}

export async function returnCourse(req: Request, res: Response): Promise<void> {
  const { reason } = validate(reasonSchema, req.body);
  await admin.sendCourseBack(req, adminId(req), idOf(req), reason);
  sendData(res, null);
}

export async function users(req: Request, res: Response): Promise<void> {
  sendData(res, await admin.getUsers(validate(userQuerySchema, req.query)));
}

export async function suspend(req: Request, res: Response): Promise<void> {
  const { reason } = validate(reasonSchema, req.body);
  await admin.suspendUser(req, adminId(req), idOf(req), reason);
  sendData(res, null);
}

export async function reinstate(req: Request, res: Response): Promise<void> {
  await admin.reinstateUser(req, adminId(req), idOf(req));
  sendData(res, null);
}

export async function payments(req: Request, res: Response): Promise<void> {
  sendData(res, await admin.getPayments(validate(paymentQuerySchema, req.query)));
}

export async function sellableCourses(_req: Request, res: Response): Promise<void> {
  sendData(res, await admin.getSellableCourses());
}

export async function recordPayment(req: Request, res: Response): Promise<void> {
  await admin.recordTransfer(req, adminId(req), validate(manualPaymentSchema, req.body));
  sendData(res, null, 201);
}

export async function refundPayment(req: Request, res: Response): Promise<void> {
  const { reason } = validate(reasonSchema, req.body);
  await admin.refund(req, adminId(req), idOf(req), reason);
  sendData(res, null);
}

export async function auditLog(req: Request, res: Response): Promise<void> {
  const { page } = validate(pageQuerySchema, req.query);
  sendData(res, await admin.getAuditPage(page));
}

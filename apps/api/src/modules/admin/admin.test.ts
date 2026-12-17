import {
  adminOverviewSchema,
  adminPaymentsSchema,
  adminUsersSchema,
  auditPageSchema,
} from '@nexatech/shared';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createApp } from '../../app.js';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import { currentStep, totpAt } from '../../lib/totp.js';
import { AuditLog } from '../audit/auditLog.model.js';
import { AdminMfa } from '../auth/adminMfa.model.js';
import { AdminSession } from '../auth/adminSession.model.js';
import { hashPassword } from '../auth/password.js';
import { Payment } from '../billing/payment.model.js';
import { Course } from '../catalog/course.model.js';
import { Track } from '../catalog/track.model.js';
import { InstructorApplication } from '../instructors/instructorApplication.model.js';
import { Enrollment } from '../learning/enrollment.model.js';
import { User } from '../users/user.model.js';

const paystack = vi.hoisted(() => ({
  configured: false,
  subaccount: vi.fn(),
  refund: vi.fn(),
}));
vi.mock('../../lib/paystack.js', () => ({
  isPaystackConfigured: () => paystack.configured,
  createSubaccount: paystack.subaccount,
  refundTransaction: paystack.refund,
}));

const HEADERS = { 'X-Requested-With': 'nexatech' };
const app = createApp();
let mongo: MongoMemoryServer;
type Agent = ReturnType<typeof request.agent>;

async function makeUser(name: string, role: 'ADMIN' | 'INSTRUCTOR' | 'LEARNER') {
  const user = await User.create({
    name,
    email: `${name}@example.com`,
    passwordHash: await hashPassword('Password1'),
    role,
    emailVerifiedAt: new Date(),
  });
  return user._id.toString();
}

async function signIn(name: string, userAgent = 'vitest-browser'): Promise<Agent> {
  const agent = request.agent(app);
  agent.set('User-Agent', userAgent).set(HEADERS);
  await agent
    .post('/v1/auth/login')
    .send({ email: `${name}@example.com`, password: 'Password1', remember: true })
    .expect(200);
  return agent;
}

const secrets = new Map<string, string>();
/** A code for a step not used yet, without waiting 30 seconds. */
async function codeFor(userId: string) {
  await AdminMfa.updateOne({ userId }, { $set: { lastStep: 0 } });
  return totpAt(secrets.get(userId) ?? '', currentStep());
}

async function enrol(agent: Agent, userId: string): Promise<string[]> {
  const setup = await agent
    .post('/v1/admin/security/enrol')
    .send({ password: 'Password1' })
    .expect(200);
  secrets.set(userId, setup.body.data.secret);
  const done = await agent
    .post('/v1/admin/security/confirm')
    .send({ code: await codeFor(userId) })
    .expect(200);
  return done.body.data.recoveryCodes;
}

let adminId: string;
let admin: Agent;
let recovery: string[];
let courseId: string;
let paidCourseId: string;

const get = async (path: string) => (await admin.get(`/v1/admin/${path}`).expect(200)).body.data;
const post = (path: string, body: object = {}) => admin.post(`/v1/admin/${path}`).send(body);
const staleCode = () =>
  AdminSession.updateMany({}, { $set: { verifiedAt: new Date(Date.now() - 6 * 60_000) } });
const freshSession = async () => {
  admin = await signIn('boss');
  await admin
    .post('/v1/admin/security/verify')
    .send({ code: await codeFor(adminId) })
    .expect(200);
};

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('nexatech'));
  await Promise.all(
    [User, AdminMfa, AdminSession, AuditLog, Payment, Enrollment].map((m) => m.init()),
  );
  adminId = await makeUser('boss', 'ADMIN');
  const teacherId = await makeUser('teacher', 'INSTRUCTOR');
  await makeUser('learner', 'LEARNER');
  const track = await Track.create({ name: 'Frontend', slug: 'frontend' });
  const base = {
    summary: 'A summary of the course.',
    description: 'A description of the course.',
    level: 'BEGINNER' as const,
    format: 'SELF_PACED' as const,
    trackId: track._id,
    trackName: track.name,
    instructorId: teacherId,
  };
  const draft = await Course.create({
    ...base,
    slug: 'in-review',
    title: 'Waiting for review',
    status: 'IN_REVIEW',
    price: { ngn: 0 },
  });
  const paid = await Course.create({
    ...base,
    slug: 'paid',
    title: 'Paid course',
    status: 'PUBLISHED',
    price: { ngn: 5_000_000 },
  });
  courseId = draft._id.toString();
  paidCourseId = paid._id.toString();
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo.stop();
});

describe('who can reach the admin API', () => {
  const routes: ['get' | 'post' | 'delete', string][] = [
    ['get', 'security/status'],
    ['get', 'overview'],
    ['get', 'applications'],
    ['get', 'users'],
    ['get', 'payments'],
    ['get', 'audit'],
    ['get', 'courses'],
    ['post', 'payments/manual'],
    ['post', 'security/enrol'],
  ];

  it('refuses visitors, learners and instructors on every route', async () => {
    const learner = await signIn('learner');
    const teacher = await signIn('teacher');
    for (const [method, path] of routes) {
      await request(app)[method](`/v1/admin/${path}`).set(HEADERS).expect(401);
      await learner[method](`/v1/admin/${path}`).expect(403);
      await teacher[method](`/v1/admin/${path}`).expect(403);
    }
  });

  it('needs more than a password', async () => {
    admin = await signIn('boss');
    const blocked = await admin.get('/v1/admin/overview').expect(403);
    expect(blocked.body.error.code).toBe('MFA_SETUP_REQUIRED');
    expect(blocked.headers['cache-control']).toBe('no-store');
  });
});

describe('two-step sign-in', () => {
  it('asks for the password before showing a secret, and stores it encrypted', async () => {
    await post('security/enrol', { password: 'wrong-password' }).expect(400);
    await post('security/enrol', {}).expect(400);
    recovery = await enrol(admin, adminId);
    expect(recovery).toHaveLength(10);

    const stored = await AdminMfa.findOne({ userId: adminId }).lean();
    expect(stored?.secret).not.toContain(secrets.get(adminId));
    expect(stored?.recoveryHashes).not.toContain(recovery[0]);
    await get('overview');
    // It cannot be replaced from the web once it is on.
    await post('security/enrol', { password: 'Password1' }).expect(409);
  });

  it('sets a cookie scripts and other sites cannot use', async () => {
    const other = await signIn('boss');
    const done = await other
      .post('/v1/admin/security/verify')
      .send({ code: await codeFor(adminId) })
      .expect(200);
    const cookie = String(done.headers['set-cookie']);
    expect(cookie).toMatch(/nt_admin=.+HttpOnly/);
    expect(cookie).toContain('SameSite=Strict');
  });

  it('accepts each code once', async () => {
    const code = await codeFor(adminId);
    await post('security/verify', { code }).expect(200);
    await post('security/verify', { code }).expect(400);
    await AdminMfa.updateOne({ userId: adminId }, { $set: { attempts: 0 } });
  });

  it('accepts each recovery code once', async () => {
    await post('security/verify', { code: recovery[0] }).expect(200);
    await post('security/verify', { code: recovery[0] }).expect(400);
    await AdminMfa.updateOne({ userId: adminId }, { $set: { attempts: 0 } });
  });

  it('locks after five wrong codes, even for parallel guesses and the right code', async () => {
    const guesses = await Promise.all(
      Array.from({ length: 20 }, () => post('security/verify', { code: '000000' })),
    );
    const evaluated = guesses.filter((r) => r.status === 400);
    expect(evaluated.length).toBeLessThanOrEqual(5);
    expect(guesses.filter((r) => r.status === 429).length).toBeGreaterThanOrEqual(15);
    await post('security/verify', { code: await codeFor(adminId) }).expect(429);

    await AdminMfa.updateOne({ userId: adminId }, { $set: { lockedUntil: new Date(0) } });
    await post('security/verify', { code: await codeFor(adminId) }).expect(200);
  });
});

describe('admin sessions', () => {
  beforeEach(freshSession);

  it('is useless from a different browser', async () => {
    await get('overview');
    admin.set('User-Agent', 'stolen-cookie-client');
    const res = await admin.get('/v1/admin/overview').expect(403);
    expect(res.body.error.code).toBe('MFA_REQUIRED');
  });

  it('ends after 15 idle minutes', async () => {
    await AdminSession.updateMany({}, { $set: { lastSeenAt: new Date(Date.now() - 16 * 60_000) } });
    await admin.get('/v1/admin/overview').expect(403);
  });

  it('ends at sign-out, even if the cookie was copied', async () => {
    const cookieFrom = (headers: unknown, name: string) =>
      String(headers).match(new RegExp(`${name}=[^;]+`))?.[0] ?? '';
    const login = await request(app)
      .post('/v1/auth/login')
      .set(HEADERS)
      .send({ email: 'boss@example.com', password: 'Password1', remember: true })
      .expect(200);
    const access = cookieFrom(login.headers['set-cookie'], 'nt_access');
    const verified = await request(app)
      .post('/v1/admin/security/verify')
      .set({ ...HEADERS, Cookie: access, 'User-Agent': 'copier' })
      .send({ code: await codeFor(adminId) })
      .expect(200);
    const both = `${access}; ${cookieFrom(verified.headers['set-cookie'], 'nt_admin')}`;
    const replay = () =>
      request(app).get('/v1/admin/overview').set({ Cookie: both, 'User-Agent': 'copier' });

    await replay().expect(200);
    await request(app)
      .post('/v1/auth/logout')
      .set({ ...HEADERS, Cookie: both })
      .expect(200);
    const after = await replay().expect(403);
    expect(after.body.error.code).toBe('MFA_REQUIRED');
  });

  it('needs a recent code for actions that move money or change access', async () => {
    await staleCode();
    const res = await post(`courses/${courseId}/publish`).expect(403);
    expect(res.body.error.code).toBe('STEP_UP_REQUIRED');
    expect((await Course.findById(courseId).lean())?.status).toBe('IN_REVIEW');
    await post('security/step-up', { code: await codeFor(adminId) }).expect(200);
    await post(`courses/${courseId}/publish`).expect(200);
  });

  it('refuses a request without the CSRF header', async () => {
    const bare = request.agent(app);
    await bare
      .post('/v1/auth/login')
      .set(HEADERS)
      .send({ email: 'boss@example.com', password: 'Password1', remember: true })
      .expect(200);
    const res = await bare.post(`/v1/admin/courses/${courseId}/publish`).expect(403);
    expect(res.body.error.code).toBe('CSRF_HEADER_MISSING');
  });

  it('loses access the moment the role is taken away', async () => {
    await User.updateOne({ _id: adminId }, { $set: { role: 'LEARNER' } });
    await admin.get('/v1/admin/overview').expect(403);
    await User.updateOne({ _id: adminId }, { $set: { role: 'ADMIN' } });
  });
});

describe('instructor applications', () => {
  const apply = async (name: string) => {
    const userId = await makeUser(name, 'LEARNER');
    const application = await InstructorApplication.create({
      userId,
      headline: 'Senior frontend engineer',
      bio: 'I have built products for years.',
      portfolioUrl: 'https://example.com',
      courseIdea: 'A course about React.',
      sampleVideoUrl: 'https://example.com/video',
      bank: { code: '058', name: 'GTBank', last4: '6789', accountName: name },
    });
    return { userId, id: application._id.toString() };
  };

  beforeAll(freshSession);
  beforeEach(() => {
    paystack.configured = false;
    paystack.subaccount.mockReset();
  });

  it('approves once however many requests arrive', async () => {
    const { userId, id } = await apply('fatima');
    const results = await Promise.all(
      Array.from({ length: 5 }, () => post(`applications/${id}/approve`)),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await User.findById(userId).lean())?.role).toBe('INSTRUCTOR');
    expect(await AuditLog.countDocuments({ action: 'instructor.approve', targetId: userId })).toBe(
      1,
    );
  });

  it('checks the account number and undoes the approval if Paystack refuses', async () => {
    paystack.configured = true;
    const { userId, id } = await apply('kunle');
    await post(`applications/${id}/approve`, { accountNumber: '0000000000' }).expect(400);

    paystack.subaccount.mockRejectedValueOnce(new Error('refused'));
    await post(`applications/${id}/approve`, { accountNumber: '0123456789' }).expect(500);
    expect((await InstructorApplication.findById(id).lean())?.status).toBe('PENDING');
    expect((await User.findById(userId).lean())?.role).toBe('LEARNER');

    paystack.subaccount.mockResolvedValueOnce('ACCT_test');
    await post(`applications/${id}/approve`, { accountNumber: '0123456789' }).expect(200);
    const user = await User.findById(userId).lean();
    expect(user?.instructor?.paystackSubaccount).toBe('ACCT_test');
    const logs = await AuditLog.find({ targetId: userId }).lean();
    expect(JSON.stringify(logs)).not.toContain('0123456789');
  });

  it('declines with a reason, and only while pending', async () => {
    const { userId, id } = await apply('grace');
    await post(`applications/${id}/decline`, { reason: 'short' }).expect(400);
    await post(`applications/${id}/decline`, { reason: 'The sample video has no sound.' }).expect(
      200,
    );
    await post(`applications/${id}/approve`).expect(409);
    expect((await User.findById(userId).lean())?.role).toBe('LEARNER');
  });
});

describe('suspending accounts', () => {
  beforeAll(freshSession);
  const reason = { reason: 'Repeated abuse in live classes.' };

  it('cuts a signed-in user off at once', async () => {
    const userId = await makeUser('musa', 'LEARNER');
    const musa = await signIn('musa');
    await musa.get('/v1/account').expect(200);
    await post(`users/${userId}/suspend`, reason).expect(200);

    await musa.get('/v1/account').expect(401);
    await musa.post('/v1/auth/refresh').expect(401);
    await request(app)
      .post('/v1/auth/login')
      .set(HEADERS)
      .send({ email: 'musa@example.com', password: 'Password1', remember: true })
      .expect(401);
    await post(`users/${userId}/suspend`, reason).expect(409);

    await post(`users/${userId}/reinstate`).expect(200);
    await signIn('musa');
  });

  it('cannot touch yourself or another administrator', async () => {
    const otherAdmin = await makeUser('second', 'ADMIN');
    await post(`users/${adminId}/suspend`, reason).expect(403);
    await post(`users/${otherAdmin}/suspend`, reason).expect(403);
  });

  it('treats search text as text, and refuses extra or nested input', async () => {
    const all = adminUsersSchema.parse(await get('users'));
    expect(all.total).toBeGreaterThan(3);
    expect(JSON.stringify(all)).not.toMatch(/passwordHash|argon2/);
    expect(adminUsersSchema.parse(await get(`users?q=${encodeURIComponent('.*')}`)).total).toBe(0);
    await admin.get('/v1/admin/users?q[$ne]=x').expect(400);
    await admin.get('/v1/admin/users?q=a&q=b').expect(400);
    await post(`users/${adminId}/suspend`, { reason: { $gt: '' } }).expect(400);
    await post(`users/${adminId}/suspend`, { ...reason, role: 'ADMIN' }).expect(400);
  });
});

describe('payments', () => {
  beforeAll(freshSession);
  const transfer = (bankReference: string, email = 'learner@example.com', amountNgn = 50_000) =>
    post('payments/manual', { email, courseId: paidCourseId, amountNgn, bankReference });

  it('refuses an amount that is not the price, and unknown learners', async () => {
    const wrong = await transfer('TRF-1', 'learner@example.com', 500).expect(400);
    expect(wrong.body.error.fields.amountNgn).toContain('50,000');
    await transfer('TRF-1', 'nobody@example.com').expect(400);
    expect(await Payment.countDocuments()).toBe(0);
  });

  it('records a transfer once, enrols the learner and splits the ledger', async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => transfer('TRF-1001')));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(await Payment.countDocuments()).toBe(1);
    // Another reference for a seat already bought leaves nothing behind.
    await transfer('TRF-1002').expect(409);
    expect(await Payment.countDocuments()).toBe(1);

    const learner = await User.findOne({ email: 'learner@example.com' }).lean();
    expect((await Enrollment.findOne({ userId: learner?._id }).lean())?.status).toBe('ACTIVE');

    const overview = adminOverviewSchema.parse(await get('overview'));
    expect(overview.grossSales).toBe(50_000);
    expect(overview.commission).toBe(10_000);
    expect(overview.payments[0]).toMatchObject({ payoutDue: true, sharePercent: 20 });
  });

  it('refunds once and removes access', async () => {
    const [payment] = adminPaymentsSchema.parse(await get('payments?q=trf-1001')).payments;
    const reason = { reason: 'Learner asked within 7 days.' };
    const results = await Promise.all(
      Array.from({ length: 5 }, () => post(`payments/${payment?.id}/refund`, reason)),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    const stored = await Payment.findById(payment?.id).lean();
    expect(stored?.ledger.filter((e) => e.type === 'REFUND')).toHaveLength(1);
    expect((await Enrollment.findOne({ paymentId: stored?._id }).lean())?.status).toBe('REFUNDED');
    expect(adminOverviewSchema.parse(await get('overview')).grossSales).toBe(0);
  });

  it('keeps the payment paid when Paystack refuses the refund', async () => {
    const payment = await Payment.create({
      reference: 'PSK-1',
      userId: new mongoose.Types.ObjectId(),
      courseId: paidCourseId,
      provider: 'PAYSTACK',
      amount: 5_000_000,
      currency: 'NGN',
      status: 'PAID',
      paidAt: new Date(),
    });
    paystack.refund.mockRejectedValueOnce(new Error('refused'));
    await post(`payments/${payment.id}/refund`, { reason: 'Duplicate charge.' }).expect(500);
    expect((await Payment.findById(payment._id).lean())?.status).toBe('PAID');
  });
});

describe('the audit log', () => {
  beforeAll(freshSession);

  it('records who did what, in an unbroken chain', async () => {
    const page = auditPageSchema.parse(await get('audit'));
    expect(page.intact).toBe(true);
    expect(page.entries[0]?.actor).toBe('boss');
    const actions = await AuditLog.distinct('action');
    expect(actions).toEqual(
      expect.arrayContaining([
        'security.mfa-enabled',
        'security.sign-in',
        'security.sign-in-failed',
        'instructor.approve',
        'user.suspend',
        'payment.record',
        'payment.refund',
        'course.publish',
      ]),
    );
    const all = await AuditLog.find().sort({ seq: 1 }).lean();
    expect(all.map((e) => e.seq)).toEqual(all.map((_, i) => i + 1));
  });

  it('cannot be edited by the application, and shows edits made to the database', async () => {
    await expect(AuditLog.updateOne({ seq: 1 }, { $set: { action: 'x' } })).rejects.toThrow(
      'append-only',
    );
    await expect(AuditLog.deleteMany({})).rejects.toThrow('append-only');
    await AuditLog.collection.updateOne({ seq: 2 }, { $set: { detail: 'nothing happened' } });
    expect(auditPageSchema.parse(await get('audit')).intact).toBe(false);
  });
});

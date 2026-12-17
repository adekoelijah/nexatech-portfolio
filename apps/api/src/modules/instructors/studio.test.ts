import {
  studioCourseSchema,
  studioEarningsSchema,
  studioOverviewSchema,
  studioSubmissionsSchema,
} from '@nexatech/shared';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import { hashPassword } from '../auth/password.js';
import { Payment } from '../billing/payment.model.js';
import { Course } from '../catalog/course.model.js';
import { Track } from '../catalog/track.model.js';
import { Enrollment } from '../learning/enrollment.model.js';
import { Notification } from '../learning/notification.model.js';
import { Submission } from '../learning/submission.model.js';
import { LiveSession } from '../live/liveSession.model.js';
import { User } from '../users/user.model.js';

const HEADERS = { 'X-Requested-With': 'nexatech' };
const DAY = 24 * 60 * 60 * 1000;
const app = createApp();
let mongo: MongoMemoryServer;
type Agent = ReturnType<typeof request.agent>;
let teacher: Agent;
let rival: Agent;
let learner: Agent;
let ids: { teacher: string; learner: string; track: string };
let courseId: string;

const send = (agent: Agent, method: 'post' | 'put' | 'patch' | 'delete', path: string) =>
  agent[method](`/v1/instructor/${path}`).set(HEADERS);
const data = async (agent: Agent, path: string) =>
  (await agent.get(`/v1/instructor/${path}`).expect(200)).body.data;

const details = () => ({
  title: 'Practical TypeScript',
  summary: 'Write safer JavaScript with types you understand.',
  description: 'A hands-on course that takes you from any to confident, strict TypeScript.',
  trackId: ids.track,
  level: 'BEGINNER',
  format: 'SELF_PACED',
  priceNgn: 0,
});
const lesson = (title: string, type = 'VIDEO') => ({
  title,
  type,
  durationMin: 10,
  dueAt: null,
  isFreePreview: false,
  required: true,
});

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('nexatech'));
  await Promise.all([User.init(), Course.init()]);
  const passwordHash = await hashPassword('Password1');
  const make = async (name: string, role: 'INSTRUCTOR' | 'LEARNER') => {
    const user = await User.create({
      name,
      email: `${name}@example.com`,
      passwordHash,
      role,
      emailVerifiedAt: new Date(),
    });
    const agent = request.agent(app);
    await agent
      .post('/v1/auth/login')
      .set(HEADERS)
      .send({ email: `${name}@example.com`, password: 'Password1', remember: true })
      .expect(200);
    return { id: user._id.toString(), agent };
  };
  const [t, r, l] = [
    await make('teacher', 'INSTRUCTOR'),
    await make('rival', 'INSTRUCTOR'),
    await make('learner', 'LEARNER'),
  ];
  teacher = t.agent;
  rival = r.agent;
  learner = l.agent;
  const track = await Track.create({ name: 'Frontend', slug: 'frontend' });
  ids = { teacher: t.id, learner: l.id, track: track._id.toString() };
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

describe('access', () => {
  it('is for instructors only, and needs the CSRF header to write', async () => {
    await request(app).get('/v1/instructor/overview').expect(401);
    await learner.get('/v1/instructor/overview').expect(403);
    await teacher.post('/v1/instructor/courses').send(details()).expect(403);
  });

  it('starts empty, without invented numbers', async () => {
    const overview = studioOverviewSchema.parse(await data(teacher, 'overview'));
    expect(overview).toMatchObject({
      activeLearners: 0,
      liveCourses: 0,
      rating: { average: null, count: 0 },
      nextSession: null,
      courses: [],
    });
    expect(overview.earnings.commissionPercent).toBeNull();
    expect(overview.earnings.monthly).toHaveLength(6);
  });
});

describe('building a course', () => {
  it('validates, then creates a draft', async () => {
    await send(teacher, 'post', 'courses')
      .send({ ...details(), priceNgn: 500 })
      .expect(400);
    await send(teacher, 'post', 'courses')
      .send({ ...details(), status: 'PUBLISHED' })
      .expect(400);
    const { body } = await send(teacher, 'post', 'courses').send(details()).expect(201);
    courseId = body.data.id;
  });

  it('cannot be read or changed by another instructor', async () => {
    await rival.get(`/v1/instructor/courses/${courseId}`).expect(403);
    await send(rival, 'patch', `courses/${courseId}`).send(details()).expect(403);
    await send(rival, 'put', `courses/${courseId}/outline`).send({ modules: [] }).expect(403);
    await send(rival, 'delete', `courses/${courseId}`).expect(403);
  });

  it('needs a lesson before review, keeps ids when reordered and locks while in review', async () => {
    await send(teacher, 'post', `courses/${courseId}/submit`).expect(400);
    await send(teacher, 'put', `courses/${courseId}/outline`)
      .send({
        modules: [
          { title: 'Basics', lessons: [lesson('Types'), lesson('Unions')] },
          { title: 'Practice', lessons: [lesson('Build a form', 'ASSIGNMENT')] },
        ],
      })
      .expect(200);

    const first = studioCourseSchema.parse(await data(teacher, `courses/${courseId}`));
    const [basics, practice] = first.modules;
    if (!basics || !practice) throw new Error('The outline was not saved');
    await send(teacher, 'put', `courses/${courseId}/outline`)
      .send({ modules: [practice, { ...basics, lessons: [...basics.lessons].reverse() }] })
      .expect(200);
    const second = studioCourseSchema.parse(await data(teacher, `courses/${courseId}`));
    expect(second.modules.map((m) => m.id)).toEqual([practice.id, basics.id]);
    expect(second.modules[1]?.lessons.map((l) => l.title)).toEqual(['Unions', 'Types']);

    await send(teacher, 'put', `courses/${courseId}/outline`)
      .send({
        modules: [
          { id: new Types.ObjectId().toString(), title: 'Not from this course', lessons: [] },
        ],
      })
      .expect(400);

    await send(teacher, 'post', `courses/${courseId}/submit`).expect(200);
    await send(teacher, 'patch', `courses/${courseId}`).send(details()).expect(409);
    await send(teacher, 'post', `courses/${courseId}/withdraw`).expect(200);
  });

  it('protects what learners have bought once published', async () => {
    await Course.updateOne({ _id: courseId }, { $set: { status: 'PUBLISHED' } });
    await send(teacher, 'patch', `courses/${courseId}`)
      .send({ ...details(), priceNgn: 5000 })
      .expect(409);
    await send(teacher, 'put', `courses/${courseId}/outline`).send({ modules: [] }).expect(409);
    await send(teacher, 'delete', `courses/${courseId}`).expect(409);
  });
});

describe('teaching', () => {
  const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();
  const schedule = (startsAt: string) =>
    send(teacher, 'post', 'sessions').send({
      courseId,
      title: 'Generics, live',
      startsAt,
      durationMin: 60,
    });

  beforeAll(async () => {
    await Enrollment.create({ userId: ids.learner, courseId, status: 'ACTIVE' });
  });

  it('schedules without overlaps and tells the learners', async () => {
    await schedule(inDays(-1)).expect(400);
    const when = inDays(3);
    await schedule(when).expect(201);
    await schedule(when).expect(409);
    await send(rival, 'post', 'sessions')
      .send({ courseId, title: 'Not mine', startsAt: inDays(5), durationMin: 60 })
      .expect(404);
    expect(await Notification.countDocuments({ userId: ids.learner })).toBe(1);

    const session = await LiveSession.findOne({ courseId }).lean();
    await send(rival, 'delete', `sessions/${session?._id.toString()}`).expect(403);
    await send(teacher, 'delete', `sessions/${session?._id.toString()}`).expect(200);
    await send(teacher, 'delete', `sessions/${session?._id.toString()}`).expect(409);
    expect(await Notification.countDocuments({ userId: ids.learner })).toBe(2);
  });

  it('grades work once, counts a pass and shows the learner the feedback', async () => {
    const course = await Course.findById(courseId).lean();
    const assignment = course?.modules
      .flatMap((m) => [...m.lessons])
      .find((l) => l.type === 'ASSIGNMENT');
    if (!assignment) throw new Error('The assignment is missing');
    const submission = await Submission.create({
      userId: ids.learner,
      courseId,
      lessonId: assignment._id,
      instructorId: ids.teacher,
      repoUrl: 'https://github.com/example/form',
    });
    const path = `submissions/${submission._id.toString()}/grade`;

    await send(rival, 'post', path).send({ status: 'PASSED', feedback: '' }).expect(403);
    await send(teacher, 'post', path).send({ status: 'NEEDS_WORK', feedback: '' }).expect(400);
    await send(teacher, 'post', path)
      .send({ status: 'PASSED', feedback: 'Clear, well-typed code.' })
      .expect(200);
    await send(teacher, 'post', path).send({ status: 'PASSED', feedback: '' }).expect(409);

    const enrollment = await Enrollment.findOne({ userId: ids.learner, courseId }).lean();
    expect(enrollment?.progress?.percent).toBe(33);
    const queue = studioSubmissionsSchema.parse(await data(teacher, 'submissions'));
    expect(queue.waiting).toHaveLength(0);
    expect(queue.graded[0]?.lessonTitle).toBe('Build a form');
    const dashboard = await learner.get('/v1/learning/dashboard').expect(200);
    expect(dashboard.body.data.assignments[0]).toMatchObject({
      status: 'PASSED',
      feedback: 'Clear, well-typed code.',
    });
  });
});

describe('earnings', () => {
  it('adds up the instructor share of paid sales, and ignores refunds', async () => {
    const sale = (
      reference: string,
      status: 'PAID' | 'PENDING' | 'REFUNDED',
      share: number,
      paidAt = new Date(),
    ) =>
      Payment.create({
        reference,
        userId: ids.learner,
        courseId,
        provider: 'PAYSTACK',
        amount: share + 100_000,
        currency: 'NGN',
        status,
        paidAt,
        split: { instructorId: ids.teacher, subaccount: 'ACCT_test', commissionBps: 2000 },
        ledger: [
          { type: 'GROSS', amount: share + 100_000, party: 'learner' },
          { type: 'INSTRUCTOR_SHARE', amount: share, party: ids.teacher },
        ],
      });
    await sale('a', 'PAID', 400_000);
    await sale('b', 'PAID', 200_000, new Date(Date.now() - 70 * DAY));
    await sale('c', 'REFUNDED', 900_000);
    await sale('d', 'PENDING', 900_000);

    const earnings = studioEarningsSchema.parse(await data(teacher, 'earnings'));
    expect(earnings).toMatchObject({ thisMonth: 4000, total: 6000, commissionPercent: 20 });
    expect(earnings.sales).toHaveLength(2);
    expect(earnings.monthly.at(-1)?.amount).toBe(4000);
    const theirs = studioEarningsSchema.parse(await data(rival, 'earnings'));
    expect(theirs.total).toBe(0);
  });
});

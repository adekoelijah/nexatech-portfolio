import { dashboardSchema, enrollResultSchema, learnerCoursesSchema } from '@nexatech/shared';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { seedDemo } from '../../../scripts/seed-demo.js';
import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import { hashPassword } from '../auth/password.js';
import { LiveSession } from '../live/liveSession.model.js';
import { User } from '../users/user.model.js';
import { Enrollment } from './enrollment.model.js';

const HEADERS = { 'X-Requested-With': 'nexatech' };
let mongo: MongoMemoryServer;
const app = createApp();

async function signIn(email: string) {
  await User.updateOne({ email }, { $set: { passwordHash: await hashPassword('Password1') } });
  const agent = request.agent(app);
  await agent
    .post('/v1/auth/login')
    .set(HEADERS)
    .send({ email, password: 'Password1' })
    .expect(200);
  return agent;
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('nexatech'));
  await User.init();
  await seedDemo('learner@example.com');
  await User.create({
    name: 'New Person',
    email: 'new@example.com',
    emailVerifiedAt: new Date(),
  });
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

describe('learner dashboard', () => {
  it('needs a signed-in user', async () => {
    await request(app).get('/v1/learning/dashboard').expect(401);
  });

  it('returns the learner’s courses, class, week, assignments and certificate', async () => {
    const agent = await signIn('learner@example.com');
    const response = await agent.get('/v1/learning/dashboard').expect(200);
    const data = dashboardSchema.parse(response.body.data);

    expect(data.courses.map((c) => c.slug)).toEqual([
      'frontend-development-with-react',
      'git-and-github-for-beginners',
    ]);
    expect(data.courses[0]).toMatchObject({ percent: 58, nextLesson: 'State and hooks' });
    expect(data.nextSession?.title).toBe('State, hooks and forms');
    expect(data.week.map((item) => item.kind)).toEqual(['LIVE', 'DUE', 'QUIZ']);
    expect(data.assignments.map((a) => a.status)).toEqual(['TO_SUBMIT', 'PASSED']);
    expect(data.certificates).toHaveLength(1);
    // The class in the banner is not listed again under this week.
    expect(data.week.map((item) => item.id)).not.toContain(data.nextSession?.id);
  });

  it('shows a new user an empty dashboard, and never another learner’s data', async () => {
    const agent = await signIn('new@example.com');
    const { body } = await agent.get('/v1/learning/dashboard').expect(200);
    expect(body.data).toMatchObject({ courses: [], week: [], assignments: [], certificates: [] });
  });

  it('opens a free course at once, and only once', async () => {
    const agent = await signIn('new@example.com');
    const enroll = (courseSlug: string) =>
      agent.post('/v1/learning/enrollments').set(HEADERS).send({ courseSlug });

    await enroll('no-such-course').expect(404);
    const first = enrollResultSchema.parse(
      (await enroll('git-and-github-for-beginners').expect(201)).body.data,
    );
    expect(first.status).toBe('ACTIVE');
    expect(first.lessonId).not.toBeNull();
    await enroll('git-and-github-for-beginners').expect(201);

    const { body } = await agent.get('/v1/learning/dashboard');
    expect(body.data.courses).toHaveLength(1);
    await agent.post('/v1/learning/enrollments').set(HEADERS).send({}).expect(400);
  });

  it('holds a seat on a paid course: on the list, free lesson open, the rest locked', async () => {
    const agent = await signIn('new@example.com');
    const enroll = () =>
      agent
        .post('/v1/learning/enrollments')
        .set(HEADERS)
        .send({ courseSlug: 'frontend-development-with-react' });

    const result = enrollResultSchema.parse((await enroll().expect(201)).body.data);
    expect(result.status).toBe('PENDING');
    // Choosing again changes nothing.
    expect(enrollResultSchema.parse((await enroll().expect(201)).body.data)).toEqual(result);

    const list = learnerCoursesSchema.parse((await agent.get('/v1/learning/courses')).body.data);
    const held = list.find((c) => c.slug === 'frontend-development-with-react');
    expect(held).toMatchObject({ state: 'PENDING', enrolled: false });

    // Not counted as learning yet, and the paid lessons stay locked.
    expect(
      (await agent.get('/v1/learning/dashboard')).body.data.courses.map(
        (c: { slug: string }) => c.slug,
      ),
    ).not.toContain('frontend-development-with-react');
    await agent
      .get(`/v1/learning/courses/frontend-development-with-react/lessons/${result.lessonId}`)
      .expect(200);
    const outline = (
      await agent.get(
        `/v1/learning/courses/frontend-development-with-react/lessons/${result.lessonId}`,
      )
    ).body.data;
    const locked = outline.modules
      .flatMap((m: { lessons: { id: string; locked: boolean }[] }) => m.lessons)
      .find((l: { locked: boolean }) => l.locked);
    await agent
      .get(`/v1/learning/courses/frontend-development-with-react/lessons/${locked.id}`)
      .expect(403);
    await agent
      .post(
        `/v1/learning/courses/frontend-development-with-react/lessons/${result.lessonId}/complete`,
      )
      .set(HEADERS)
      .expect(403);
  });

  it('opens a held seat when payment is not required, and never for a refunded learner', async () => {
    const agent = await signIn('new@example.com');
    const slug = 'frontend-development-with-react';
    const enroll = () =>
      agent.post('/v1/learning/enrollments').set(HEADERS).send({ courseSlug: slug });
    await enroll().expect(201);

    env.ENROLLMENT_WITHOUT_PAYMENT = true;
    try {
      expect(enrollResultSchema.parse((await enroll().expect(201)).body.data).status).toBe(
        'ACTIVE',
      );
      const { body } = await agent.get('/v1/learning/dashboard');
      expect(body.data.courses.map((c: { slug: string }) => c.slug)).toContain(slug);

      const user = await User.findOne({ email: 'new@example.com' });
      await Enrollment.updateOne({ userId: user?._id }, { $set: { status: 'REFUNDED' } });
      await enroll().expect(403);
    } finally {
      env.ENROLLMENT_WITHOUT_PAYMENT = false;
    }
  });

  it('accepts one submission, only from an enrolled learner, with a GitHub link', async () => {
    const learner = await signIn('learner@example.com');
    const { body } = await learner.get('/v1/learning/dashboard');
    const { lessonId } = body.data.assignments[0];
    const repoUrl = 'https://github.com/example/signup-form';
    const submit = (agent: typeof learner, url = repoUrl) =>
      agent.post('/v1/learning/submissions').set(HEADERS).send({ lessonId, repoUrl: url });

    await submit(await signIn('new@example.com')).expect(403);
    await submit(learner, 'https://evil.example.com/x').expect(400);
    await submit(learner).expect(201);
    await submit(learner).expect(409);
  });

  it('lists a class once even if it was entered twice', async () => {
    const original = await LiveSession.findOne({ title: 'Office hours' }).lean();
    await LiveSession.create({
      cohortId: original?.cohortId,
      courseId: original?.courseId,
      instructorId: original?.instructorId,
      title: 'Office hours ',
      // Same class, typed in again a few seconds apart.
      startsAt: new Date(
        Math.floor((original?.startsAt.getTime() ?? 0) / 60_000) * 60_000 + 30_000,
      ),
      durationMin: 90,
      roomName: 'duplicate-room',
    });

    const agent = await signIn('learner@example.com');
    const { body } = await agent.get('/v1/learning/dashboard');
    expect(body.data.sessions.map((item: { title: string }) => item.title.trim())).toEqual([
      'State, hooks and forms',
      'Office hours',
    ]);
  });

  it('shows which courses the learner already has', async () => {
    const agent = await signIn('learner@example.com');
    const { body } = await agent.get('/v1/learning/courses').expect(200);
    const courses = learnerCoursesSchema.parse(body.data);
    expect(courses.length).toBeGreaterThan(20);
    expect(courses.filter((course) => course.enrolled)).toHaveLength(3);
  });

  it('rejects writes without the CSRF header', async () => {
    const agent = await signIn('learner@example.com');
    await agent.post('/v1/learning/notifications/read').expect(403);
  });
});

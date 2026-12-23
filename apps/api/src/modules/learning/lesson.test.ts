import {
  completionSchema,
  lessonViewSchema,
  playbackSchema,
  quizResultSchema,
  type LessonView,
} from '@nexatech/shared';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { seedDemo } from '../../../scripts/seed-demo.js';
import { createApp } from '../../app.js';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import { hashPassword } from '../auth/password.js';
import { User } from '../users/user.model.js';

const HEADERS = { 'X-Requested-With': 'nexatech' };
const REACT = 'frontend-development-with-react';
const GIT = 'git-and-github-for-beginners';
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

type Agent = Awaited<ReturnType<typeof signIn>>;

async function view(agent: Agent, slug: string, lessonId: string): Promise<LessonView> {
  const response = await agent.get(`/v1/learning/courses/${slug}/lessons/${lessonId}`).expect(200);
  return lessonViewSchema.parse(response.body.data);
}

async function resume(agent: Agent, slug: string): Promise<string> {
  const response = await agent.get(`/v1/learning/courses/${slug}/resume`).expect(200);
  return response.body.data.lessonId as string;
}

function find(lessons: LessonView, title: string) {
  const found = lessons.modules.flatMap((m) => m.lessons).find((l) => l.title === title);
  if (!found) throw new Error(`No lesson called ${title}`);
  return found;
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('nexatech'));
  await User.init();
  await seedDemo('learner@example.com');
  await User.create({ name: 'New Person', email: 'new@example.com', emailVerifiedAt: new Date() });
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

describe('lesson page', () => {
  it('needs a signed-in user', async () => {
    await request(app).get(`/v1/learning/courses/${REACT}/resume`).expect(401);
  });

  it('opens the first unfinished lesson and shows the outline, notes and resources', async () => {
    const agent = await signIn('learner@example.com');
    const first = await resume(agent, REACT);
    const lesson = await view(agent, REACT, first);

    expect(lesson.lesson).toMatchObject({ title: 'State and hooks', moduleNumber: 3 });
    expect(lesson.access).toBe('ENROLLED');
    expect(lesson.hasVideo).toBe(true);
    expect(lesson.content.body).toContain('useState');
    expect(lesson.content.resources.length).toBeGreaterThan(0);
    expect(lesson.progress).toMatchObject({ completed: 7, total: 12, percent: 58 });
    expect(lesson.modules).toHaveLength(4);
    expect(find(lesson, 'State and hooks').state).toBe('CURRENT');
    expect(find(lesson, 'Components and props').state).toBe('DONE');
    expect(lesson.next?.title).toBe('Forms and routing');
  });

  it('never sends quiz answers to the browser', async () => {
    const agent = await signIn('learner@example.com');
    const outline = await view(agent, REACT, await resume(agent, REACT));
    const quiz = find(outline, 'Deploying to Vercel');
    expect(quiz.questions).toBe(4);

    const response = await agent
      .get(`/v1/learning/courses/${REACT}/lessons/${quiz.id}`)
      .expect(200);
    expect(JSON.stringify(response.body)).not.toContain('answerIndex');
    expect(lessonViewSchema.parse(response.body.data).content.quiz?.questions).toHaveLength(4);
  });

  it('refuses a lesson from another course, a bad id and a course the learner does not have', async () => {
    const agent = await signIn('learner@example.com');
    const react = await view(agent, REACT, await resume(agent, REACT));
    await agent.get(`/v1/learning/courses/${GIT}/lessons/${react.lesson.id}`).expect(404);
    await agent.get(`/v1/learning/courses/${REACT}/lessons/not-an-id`).expect(400);
    await agent.get('/v1/learning/courses/no-such-course/resume').expect(404);

    const stranger = await signIn('new@example.com');
    // Without the course, the way in is its free lesson. Everything else stays shut.
    const entry = await resume(stranger, REACT);
    expect((await view(stranger, REACT, entry)).lesson.isFreePreview).toBe(true);
    await stranger.get(`/v1/learning/courses/${REACT}/lessons/${react.lesson.id}`).expect(403);
  });

  it('lets anyone signed in read a free-preview lesson, but saves nothing for them', async () => {
    const agent = await signIn('learner@example.com');
    const outline = await view(agent, REACT, await resume(agent, REACT));
    const free = find(outline, 'Semantic HTML');

    const stranger = await signIn('new@example.com');
    const preview = await view(stranger, REACT, free.id);
    expect(preview.access).toBe('PREVIEW');
    expect(preview.progress.completed).toBe(0);
    expect(find(preview, 'State and hooks').locked).toBe(true);

    await stranger
      .post(`/v1/learning/courses/${REACT}/lessons/${free.id}/complete`)
      .set(HEADERS)
      .expect(403);
    await stranger
      .put(`/v1/learning/lessons/${free.id}/note`)
      .set(HEADERS)
      .send({ body: 'hello' })
      .expect(403);
    const playback = await stranger.get(`/v1/learning/lessons/${free.id}/playback`).expect(200);
    expect(playbackSchema.parse(playback.body.data).sources[0]?.url).toMatch(/^https:/);
  });
});

describe('finishing lessons', () => {
  it('records a completion once, moves progress on and points to the next lesson', async () => {
    const agent = await signIn('learner@example.com');
    const current = await view(agent, REACT, await resume(agent, REACT));
    const path = `/v1/learning/courses/${REACT}/lessons/${current.lesson.id}/complete`;

    const first = completionSchema.parse(
      (await agent.post(path).set(HEADERS).expect(200)).body.data,
    );
    expect(first.percent).toBe(67);
    expect(first.next?.title).toBe('Forms and routing');
    // Pressing it again changes nothing.
    const again = completionSchema.parse(
      (await agent.post(path).set(HEADERS).expect(200)).body.data,
    );
    expect(again.percent).toBe(67);

    const after = await view(agent, REACT, current.lesson.id);
    expect(after.completed).toBe(true);
    expect(after.progress.completed).toBe(8);
    expect(
      (await agent.get('/v1/learning/dashboard').expect(200)).body.data.courses[0],
    ).toMatchObject({
      percent: 67,
    });
  });

  it('does not let a learner complete quizzes or assignments by pressing the button', async () => {
    const agent = await signIn('learner@example.com');
    const outline = await view(agent, REACT, await resume(agent, REACT));
    for (const title of ['Deploying to Vercel', 'Forms and routing']) {
      await agent
        .post(`/v1/learning/courses/${REACT}/lessons/${find(outline, title).id}/complete`)
        .set(HEADERS)
        .expect(409);
    }
  });

  it('issues the certificate when the last required lesson is finished', async () => {
    const agent = await signIn('learner@example.com');
    let lessonId = await resume(agent, GIT);
    let result = null;
    for (let step = 0; step < 10 && !result?.certificate; step++) {
      const response = await agent
        .post(`/v1/learning/courses/${GIT}/lessons/${lessonId}/complete`)
        .set(HEADERS)
        .expect(200);
      result = completionSchema.parse(response.body.data);
      if (result.next) lessonId = result.next.id;
    }
    expect(result?.certificate).toMatch(/^NXT-\d{4}-\d{4,8}-[A-Z2-9]{6}$/);
    expect(result?.percent).toBe(100);
  });
});

describe('quiz', () => {
  async function quizId(agent: Agent) {
    return find(await view(agent, REACT, await resume(agent, REACT)), 'Deploying to Vercel').id;
  }

  it('marks the answers, keeps the right ones secret and completes the lesson on a pass', async () => {
    const agent = await signIn('learner@example.com');
    const id = await quizId(agent);
    const url = `/v1/learning/lessons/${id}/quiz`;

    const failed = quizResultSchema.parse(
      (
        await agent
          .post(url)
          .set(HEADERS)
          .send({ answers: [1, 0, 0, 0] })
          .expect(200)
      ).body.data,
    );
    expect(failed).toMatchObject({ passed: false, correct: 0, score: 0, completion: null });
    const stillOpen = await view(agent, REACT, id);
    expect(stillOpen.completed).toBe(false);

    const passed = quizResultSchema.parse(
      (
        await agent
          .post(url)
          .set(HEADERS)
          .send({ answers: [0, 1, 2, 0] })
          .expect(200)
      ).body.data,
    );
    // Three of four is 75%, which passes.
    expect(passed).toMatchObject({ passed: true, correct: 3, score: 75 });
    expect(passed.results).toEqual([true, true, true, false]);
    expect(passed.completion).not.toBeNull();

    const done = await view(agent, REACT, id);
    expect(done.completed).toBe(true);
    expect(done.content.quiz?.best).toBe(75);
  });

  it('rejects an incomplete or impossible answer sheet', async () => {
    const agent = await signIn('learner@example.com');
    const url = `/v1/learning/lessons/${await quizId(agent)}/quiz`;
    await agent
      .post(url)
      .set(HEADERS)
      .send({ answers: [0, 1] })
      .expect(400);
    await agent
      .post(url)
      .set(HEADERS)
      .send({ answers: [9, 9, 9, 9] })
      .expect(400);
    await agent
      .post(url)
      .set(HEADERS)
      .send({ answers: [0, 0, 0, 0], extra: true })
      .expect(400);
    await request(app)
      .post(url)
      .set(HEADERS)
      .send({ answers: [0, 0, 0, 0] })
      .expect(401);
  });

  it('is only for quiz lessons, and only for enrolled learners', async () => {
    const agent = await signIn('learner@example.com');
    const outline = await view(agent, REACT, await resume(agent, REACT));
    await agent
      .post(`/v1/learning/lessons/${find(outline, 'State and hooks').id}/quiz`)
      .set(HEADERS)
      .send({ answers: [0] })
      .expect(404);
    const stranger = await signIn('new@example.com');
    await stranger
      .post(`/v1/learning/lessons/${await quizId(agent)}/quiz`)
      .set(HEADERS)
      .send({ answers: [0, 0, 0, 0] })
      .expect(403);
  });
});

describe('notes, progress and playback', () => {
  it('saves a note per lesson and returns it with the lesson', async () => {
    const agent = await signIn('learner@example.com');
    const id = await resume(agent, REACT);
    const url = `/v1/learning/lessons/${id}/note`;

    await agent.put(url).set(HEADERS).send({ body: 'Effects run after render' }).expect(200);
    await agent
      .put(url)
      .set(HEADERS)
      .send({ body: 'Effects run after render, not during' })
      .expect(200);
    expect((await view(agent, REACT, id)).note).toBe('Effects run after render, not during');

    await agent
      .put(url)
      .set(HEADERS)
      .send({ body: 'x'.repeat(20_001) })
      .expect(400);
    await request(app).put(url).set(HEADERS).send({ body: 'hi' }).expect(401);
    // Notes are private to their owner.
    const stranger = await signIn('new@example.com');
    expect((await view(stranger, REACT, await freeLesson(agent))).note).toBe('');
  });

  async function freeLesson(agent: Agent) {
    return find(await view(agent, REACT, await resume(agent, REACT)), 'Semantic HTML').id;
  }

  it('remembers the furthest point reached, and never moves back', async () => {
    const agent = await signIn('learner@example.com');
    const id = await resume(agent, REACT);
    const url = `/v1/learning/courses/${REACT}/lessons/${id}/progress`;

    await agent.put(url).set(HEADERS).send({ watchSeconds: 120 }).expect(200);
    await agent.put(url).set(HEADERS).send({ watchSeconds: 45 }).expect(200);
    expect((await view(agent, REACT, id)).watchSeconds).toBe(120);

    await agent.put(url).set(HEADERS).send({ watchSeconds: -5 }).expect(400);
    await agent.put(url).set(HEADERS).send({ watchSeconds: 'lots' }).expect(400);
  });

  it('gives a playback link only where there is a video, and never caches it', async () => {
    const agent = await signIn('learner@example.com');
    const outline = await view(agent, REACT, await resume(agent, REACT));

    const ok = await agent
      .get(`/v1/learning/lessons/${find(outline, 'State and hooks').id}/playback`)
      .expect(200);
    expect(ok.headers['cache-control']).toContain('no-store');
    expect(Date.parse(playbackSchema.parse(ok.body.data).expiresAt)).toBeGreaterThan(Date.now());

    await agent
      .get(`/v1/learning/lessons/${find(outline, 'Values and functions').id}/playback`)
      .expect(404);
    await request(app)
      .get(`/v1/learning/lessons/${find(outline, 'State and hooks').id}/playback`)
      .expect(401);
  });
});

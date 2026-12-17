import { createHash } from 'node:crypto';

import { classroomSchema, classTokenSchema, teachingSchema } from '@nexatech/shared';
import { decodeJwt } from 'jose';
import { AccessToken } from 'livekit-server-sdk';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createApp } from '../../app.js';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import * as livekit from '../../lib/livekit.js';
import { hashPassword } from '../auth/password.js';
import { Course } from '../catalog/course.model.js';
import { Enrollment } from '../learning/enrollment.model.js';
import { User } from '../users/user.model.js';
import { Attendance } from './attendance.model.js';
import { classState } from './classroom.service.js';
import { LiveSession } from './liveSession.model.js';

// Tokens and webhook signatures are real; only calls to the LiveKit server are replaced.
vi.mock('../../lib/livekit.js', async (original) => ({
  ...(await original<typeof livekit>()),
  listPeople: vi.fn(),
  setHand: vi.fn(),
  muteTrack: vi.fn(),
  removePerson: vi.fn(),
  closeRoom: vi.fn(),
}));

const HEADERS = { 'X-Requested-With': 'nexatech' };
const MINUTE = 60_000;
const app = createApp();
let mongo: MongoMemoryServer;
let ids: Record<'teacher' | 'learner' | 'outsider' | 'otherCohort', string>;
let courseId: Types.ObjectId;
let cohortId: Types.ObjectId;

type Agent = ReturnType<typeof request.agent>;
const agents = {} as Record<keyof typeof ids, Agent>;

async function createSession(startsInMin = 5, extra: object = {}) {
  const session = await LiveSession.create({
    cohortId,
    courseId,
    instructorId: ids.teacher,
    title: 'State and hooks',
    startsAt: new Date(Date.now() + startsInMin * MINUTE),
    durationMin: 60,
    roomName: `room-${new Types.ObjectId().toString()}`,
    ...extra,
  });
  return { id: session._id.toString(), room: session.roomName };
}

const post = (agent: Agent, path: string, body: object = {}) =>
  agent.post(`/v1/live/sessions/${path}`).set(HEADERS).send(body);

async function webhook(payload: object, signWith = 'test-livekit-secret-0123456789abcdef') {
  const body = JSON.stringify(payload);
  const token = new AccessToken('test-key', signWith);
  token.sha256 = createHash('sha256').update(body).digest('base64');
  return request(app)
    .post('/v1/webhooks/livekit')
    .set('Content-Type', 'application/webhook+json')
    .set('Authorization', await token.toJwt())
    .send(body);
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('nexatech'));
  await Promise.all([User.init(), LiveSession.init()]);
  const passwordHash = await hashPassword('Password1');
  const names = ['teacher', 'learner', 'outsider', 'otherCohort'] as const;
  const users = await Promise.all(
    names.map((name) =>
      User.create({
        name,
        email: `${name}@example.com`,
        passwordHash,
        emailVerifiedAt: new Date(),
        role: name === 'teacher' ? 'INSTRUCTOR' : 'LEARNER',
      }),
    ),
  );
  ids = Object.fromEntries(users.map((u, i) => [names[i], u._id.toString()])) as typeof ids;

  cohortId = new Types.ObjectId();
  courseId = new Types.ObjectId();
  // Inserted directly: only the fields the classroom reads matter here.
  await Course.collection.insertOne({
    _id: courseId,
    slug: 'react',
    title: 'React',
    modules: [],
  });
  await Enrollment.create([
    { userId: ids.learner, courseId, cohortId, status: 'ACTIVE' },
    { userId: ids.otherCohort, courseId, cohortId: new Types.ObjectId(), status: 'ACTIVE' },
  ]);

  for (const name of names) {
    const agent = request.agent(app);
    await agent
      .post('/v1/auth/login')
      .set(HEADERS)
      .send({ email: `${name}@example.com`, password: 'Password1', remember: true })
      .expect(200);
    agents[name] = agent;
  }
});

beforeEach(() => {
  vi.mocked(livekit.listPeople).mockReset().mockResolvedValue([]);
  vi.mocked(livekit.setHand).mockReset();
  vi.mocked(livekit.muteTrack).mockReset();
  vi.mocked(livekit.removePerson).mockReset();
  vi.mocked(livekit.closeRoom).mockReset();
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

describe('who may enter a class', () => {
  it('needs sign-in and enrollment in the right cohort', async () => {
    const { id } = await createSession();
    await request(app).get(`/v1/live/sessions/${id}`).expect(401);
    await agents.outsider.get(`/v1/live/sessions/${id}`).expect(403);
    await agents.otherCohort.get(`/v1/live/sessions/${id}`).expect(403);
    await post(agents.outsider, `${id}/token`).expect(403);
    await agents.learner.get(`/v1/live/sessions/${new Types.ObjectId().toString()}`).expect(404);
    await agents.learner.get('/v1/live/sessions/not-an-id').expect(400);

    const { body } = await agents.learner.get(`/v1/live/sessions/${id}`).expect(200);
    expect(classroomSchema.parse(body.data)).toMatchObject({
      state: 'OPEN',
      isHost: false,
      instructorName: 'teacher',
      courseTitle: 'React',
      recordingAvailable: false,
    });
  });

  it('opens 15 minutes early and closes afterwards', async () => {
    const early = await createSession(30);
    await post(agents.learner, `${early.id}/token`).expect(409);
    await post(agents.teacher, `${early.id}/token`).expect(409);
    const past = await createSession(-200);
    await post(agents.learner, `${past.id}/token`).expect(409);

    const at = (status: 'LIVE' | 'SCHEDULED', startsInMin: number) =>
      classState({
        status,
        startsAt: new Date(Date.now() + startsInMin * MINUTE),
        durationMin: 60,
      });
    expect(at('SCHEDULED', 16)).toBe('TOO_EARLY');
    expect(at('SCHEDULED', 14)).toBe('OPEN');
    expect(at('SCHEDULED', -121)).toBe('ENDED');
    expect(at('LIVE', -121)).toBe('OPEN');
    expect(at('LIVE', -241)).toBe('ENDED');
  });

  it('gives a learner a mic and camera, and only the instructor a screen share', async () => {
    const { id, room } = await createSession();
    const join = async (agent: Agent) => {
      const { body } = await post(agent, `${id}/token`).expect(200);
      return decodeJwt(classTokenSchema.parse(body.data).token) as {
        sub: string;
        video: Record<string, unknown>;
      };
    };

    const learner = await join(agents.learner);
    expect(learner.sub).toBe(ids.learner);
    expect(learner.video).toMatchObject({
      room,
      roomJoin: true,
      canPublishSources: ['camera', 'microphone'],
      canUpdateOwnMetadata: false,
    });
    expect(learner.video.roomAdmin).toBeUndefined();
    expect((await LiveSession.findById(id).lean())?.status).toBe('SCHEDULED');

    const teacher = await join(agents.teacher);
    expect(teacher.video.canPublishSources).toContain('screen_share');
    expect((await LiveSession.findById(id).lean())?.status).toBe('LIVE');
  });

  it('lists the classes an instructor teaches', async () => {
    const { id } = await createSession();
    const { body } = await agents.teacher.get('/v1/live/teaching').expect(200);
    expect(teachingSchema.parse(body.data).map((s) => s.id)).toContain(id);
    const other = await agents.learner.get('/v1/live/teaching').expect(200);
    expect(other.body.data).toEqual([]);
  });
});

describe('inside the class', () => {
  const person = (identity: string, hand?: string): livekit.RoomPerson => ({
    identity,
    attributes: Object.fromEntries(hand ? [['hand', hand]] : []),
    microphones: ['TR_mic'],
  });

  it('raises a hand only for someone in the room', async () => {
    const { id, room } = await createSession();
    await post(agents.learner, `${id}/hand`, { raised: true }).expect(409);
    vi.mocked(livekit.listPeople).mockResolvedValue([person(ids.learner)]);
    await post(agents.learner, `${id}/hand`, { raised: true }).expect(200);
    expect(livekit.setHand).toHaveBeenCalledWith(room, ids.learner, expect.stringMatching(/^\d+$/));
  });

  it('lets only the instructor moderate', async () => {
    const { id, room } = await createSession();
    vi.mocked(livekit.listPeople).mockResolvedValue([person(ids.learner, '1')]);
    await post(agents.learner, `${id}/participants/${ids.teacher}/mute`).expect(403);
    await post(agents.learner, `${id}/hands/lower`).expect(403);
    await post(agents.learner, `${id}/end`).expect(403);
    await post(agents.learner, `${id}/recording`, { active: true }).expect(403);

    await post(agents.teacher, `${id}/participants/${ids.learner}/mute`).expect(200);
    expect(livekit.muteTrack).toHaveBeenCalledWith(room, ids.learner, 'TR_mic');
    await post(agents.teacher, `${id}/hands/lower`).expect(200);
    expect(livekit.setHand).toHaveBeenCalledWith(room, ids.learner, '');
    // Recording is off because no storage is configured.
    await post(agents.teacher, `${id}/recording`, { active: true }).expect(503);
  });

  it('keeps a removed learner out, but never removes the instructor', async () => {
    const { id, room } = await createSession();
    const remove = (userId: string) =>
      agents.teacher.delete(`/v1/live/sessions/${id}/participants/${userId}`).set(HEADERS);
    await remove(ids.teacher).expect(400);
    await remove(ids.learner).expect(200);
    expect(livekit.removePerson).toHaveBeenCalledWith(room, ids.learner);
    await post(agents.learner, `${id}/token`).expect(403);
    const { body } = await agents.learner.get(`/v1/live/sessions/${id}`).expect(200);
    expect(body.data.removed).toBe(true);
  });

  it('ends the class for everyone', async () => {
    const { id, room } = await createSession();
    await post(agents.teacher, `${id}/end`).expect(200);
    expect(livekit.closeRoom).toHaveBeenCalledWith(room);
    await post(agents.learner, `${id}/token`).expect(409);
  });

  it('rejects writes without the CSRF header', async () => {
    const { id } = await createSession();
    await agents.teacher.post(`/v1/live/sessions/${id}/end`).expect(403);
  });
});

describe('LiveKit webhooks', () => {
  const event = (name: string, room: string, identity: string) => ({
    event: name,
    room: { name: room },
    participant: { identity },
  });

  it('refuses a bad signature', async () => {
    const { room, id } = await createSession();
    const response = await webhook(event('participant_joined', room, ids.teacher), 'x'.repeat(40));
    expect(response.status).toBe(401);
    expect((await LiveSession.findById(id).lean())?.status).toBe('SCHEDULED');
  });

  it('records attendance and marks the class live when the instructor arrives', async () => {
    const { room, id } = await createSession();
    expect((await webhook(event('participant_joined', room, ids.learner))).status).toBe(200);
    await webhook(event('participant_joined', room, ids.teacher));
    expect((await LiveSession.findById(id).lean())?.status).toBe('LIVE');

    await webhook(event('participant_left', room, ids.learner));
    const record = await Attendance.findOne({ sessionId: id, userId: ids.learner }).lean();
    expect(record?.leftAt).toBeInstanceOf(Date);
  });

  it('disconnects someone arriving after the class ended', async () => {
    const { room } = await createSession(5, { status: 'ENDED' });
    await webhook(event('participant_joined', room, ids.learner));
    expect(livekit.removePerson).toHaveBeenCalledWith(room, ids.learner);
  });
});

import { certificateCheckSchema, certificateSchema } from '@nexatech/shared';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import { hashPassword } from '../auth/password.js';
import { Course } from '../catalog/course.model.js';
import { Track } from '../catalog/track.model.js';
import { Enrollment } from '../learning/enrollment.model.js';
import { User } from '../users/user.model.js';
import { Certificate } from './certificate.model.js';
import { revokeCertificate } from './certificate.service.js';

const HEADERS = { 'X-Requested-With': 'nexatech' };
const app = createApp();
let mongo: MongoMemoryServer;
type Agent = ReturnType<typeof request.agent>;
let ada: Agent;
let other: Agent;
let adaId: Types.ObjectId;
let courseId: Types.ObjectId;
const lessonIds = [new Types.ObjectId(), new Types.ObjectId(), new Types.ObjectId()];

async function person(name: string, email: string) {
  const user = await User.create({
    name,
    email,
    passwordHash: await hashPassword('Password1'),
    emailVerifiedAt: new Date(),
  });
  const agent = request.agent(app);
  await agent
    .post('/v1/auth/login')
    .set(HEADERS)
    .send({ email, password: 'Password1', remember: true })
    .expect(200);
  return { id: user._id, agent };
}

const finish = (count: number) =>
  Enrollment.updateOne(
    { userId: adaId, courseId },
    {
      $set: {
        'progress.lessons': lessonIds
          .slice(0, count)
          .map((lessonId) => ({ lessonId, completedAt: new Date() })),
      },
    },
  );
const dashboard = async () =>
  (await ada.get('/v1/learning/dashboard').expect(200)).body.data.certificates as {
    serial: string;
  }[];

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('nexatech'));
  await Promise.all([User.init(), Certificate.init(), Enrollment.init()]);
  const a = await person('Ada Okafor', 'ada@example.com');
  ({ id: adaId, agent: ada } = a);
  other = (await person('Someone Else', 'else@example.com')).agent;
  const teacher = await User.create({ name: 'Tunde Bello', email: 't@example.com' });
  const track = await Track.create({ name: 'Frontend', slug: 'frontend' });
  const course = await Course.create({
    slug: 'html-css',
    title: 'HTML and CSS Basics',
    summary: 'A summary.',
    description: 'A description.',
    level: 'BEGINNER',
    format: 'SELF_PACED',
    status: 'PUBLISHED',
    price: { ngn: 0 },
    trackId: track._id,
    trackName: track.name,
    instructorId: teacher._id,
    modules: [
      {
        title: 'Basics',
        order: 1,
        lessons: lessonIds.map((_id, i) => ({
          _id,
          title: `Lesson ${i + 1}`,
          type: 'VIDEO',
          order: i + 1,
          durationMin: 60,
          // The third is optional.
          required: i < 2,
        })),
      },
    ],
  });
  courseId = course._id;
  await Enrollment.create({ userId: adaId, courseId, status: 'ACTIVE' });
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo.stop();
});

describe('certificates', () => {
  let serial: string;

  it('is not issued while a required lesson is unfinished, whatever the status says', async () => {
    await finish(1);
    await Enrollment.updateOne({ userId: adaId }, { $set: { status: 'COMPLETED' } });
    expect(await dashboard()).toHaveLength(0);
  });

  it('is issued once when every required lesson is done, even with parallel requests', async () => {
    await finish(2);
    await Promise.all(Array.from({ length: 6 }, dashboard));
    expect(await Certificate.countDocuments()).toBe(1);
    serial = (await dashboard())[0]?.serial ?? '';
    expect(serial).toMatch(/^NXT-\d{4}-\d{4}-[A-Z2-9]{6}$/);
  });

  it('carries the learner and course details as they were when issued', async () => {
    await User.updateOne({ _id: adaId }, { $set: { name: 'Another Name' } });
    const res = await ada.get(`/v1/certificates/${serial}`).expect(200);
    expect(certificateSchema.parse(res.body.data)).toMatchObject({
      learnerName: 'Ada Okafor',
      courseTitle: 'HTML and CSS Basics',
      instructorName: 'Tunde Bello',
      level: 'BEGINNER',
      lessonCount: 2,
      hours: 2,
      revoked: false,
    });
  });

  it('shows the full certificate only to its holder', async () => {
    await other.get(`/v1/certificates/${serial}`).expect(404);
    await request(app).get(`/v1/certificates/${serial}`).expect(401);
  });

  it('lets anyone verify it, revealing only the essentials', async () => {
    const res = await request(app)
      .get(`/v1/certificates/verify/${serial.toLowerCase()}`)
      .expect(200);
    expect(Object.keys(res.body.data).sort()).toEqual(
      Object.keys(certificateCheckSchema.shape).sort(),
    );
    expect(JSON.stringify(res.body)).not.toContain('ada@example.com');
    await request(app).get('/v1/certificates/verify/NXT-2026-9999-AAAAAA').expect(404);
    await request(app).get('/v1/certificates/verify/NXT-2026-0001').expect(400);
  });

  it('says so when it has been revoked', async () => {
    await revokeCertificate(adaId, courseId);
    const res = await request(app).get(`/v1/certificates/verify/${serial}`).expect(200);
    expect(res.body.data.revoked).toBe(true);
  });
});

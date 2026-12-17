import { accountSchema } from '@nexatech/shared';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import { User } from '../users/user.model.js';
import { describeDevice } from './account.service.js';
import { hashPassword } from './password.js';

const HEADERS = { 'X-Requested-With': 'nexatech' };
const app = createApp();
let mongo: MongoMemoryServer;

async function signIn(password = 'Password1') {
  const agent = request.agent(app);
  await agent
    .post('/v1/auth/login')
    .set(HEADERS)
    .send({ email: 'ada@example.com', password, remember: true })
    .expect(200);
  return agent;
}

const read = async (agent: Awaited<ReturnType<typeof signIn>>) =>
  accountSchema.parse((await agent.get('/v1/account').expect(200)).body.data);

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri('nexatech'));
  await User.init();
  await User.create({
    name: 'Ada',
    email: 'ada@example.com',
    emailVerifiedAt: new Date(),
    passwordHash: await hashPassword('Password1'),
  });
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
});

describe('account settings', () => {
  it('needs a signed-in user and never returns secrets', async () => {
    await request(app).get('/v1/account').expect(401);
    const agent = await signIn();
    const response = await agent.get('/v1/account').expect(200);
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|tokenHash|argon2/);
  });

  it('updates the name, and nothing else', async () => {
    const agent = await signIn();
    const patch = (body: object) => agent.patch('/v1/account').set(HEADERS).send(body);
    await patch({ name: 'A' }).expect(400);
    await patch({ name: 'Ada Okafor', role: 'ADMIN' }).expect(400);
    await patch({ name: 'Ada Okafor' }).expect(200);
    expect((await read(agent)).name).toBe('Ada Okafor');
  });

  it('signs out other devices but keeps this one', async () => {
    const phone = await signIn();
    const laptop = await signIn();
    const before = await read(laptop);
    expect(before.sessions.filter((s) => s.current)).toHaveLength(1);

    await laptop.delete('/v1/account/sessions').set(HEADERS).expect(200);
    expect((await read(laptop)).sessions).toHaveLength(1);
    await phone.post('/v1/auth/refresh').set(HEADERS).expect(401);
    await laptop.post('/v1/auth/refresh').set(HEADERS).expect(200);
  });

  it('changes the password only with the current one, and ends other sessions', async () => {
    const other = await signIn();
    const agent = await signIn();
    const change = (currentPassword: string) =>
      agent
        .post('/v1/account/password')
        .set(HEADERS)
        .send({ currentPassword, newPassword: 'Password2' });

    await change('wrong-password1').expect(400);
    await change('Password1').expect(200);
    await other.post('/v1/auth/refresh').set(HEADERS).expect(401);
    await agent.post('/v1/auth/refresh').set(HEADERS).expect(200);
    await signIn('Password2');
  });

  it('names devices in plain words', () => {
    expect(describeDevice('Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537 Edg/130')).toBe(
      'Edge on Windows',
    );
    expect(describeDevice('')).toBe('Unknown device');
  });
});

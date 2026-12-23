import { accountSchema } from '@nexatech/shared';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import { User } from '../users/user.model.js';
import { describeDevice, disconnectProvider } from './account.service.js';
import { linkProvider } from './oauth.service.js';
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

  it('saves profile details and clears them when emptied', async () => {
    const agent = await signIn();
    const patch = (body: object) => agent.patch('/v1/account').set(HEADERS).send(body);
    await patch({ name: 'Ada Okafor', timezone: 'Mars/Olympus' }).expect(400);
    await patch({ name: 'Ada Okafor', bio: 'x'.repeat(301) }).expect(400);
    await patch({
      name: 'Ada Okafor',
      headline: 'Frontend engineer',
      bio: 'Learning in public.',
      timezone: 'Africa/Lagos',
    }).expect(200);
    const saved = await read(agent);
    expect(saved).toMatchObject({
      headline: 'Frontend engineer',
      bio: 'Learning in public.',
      timezone: 'Africa/Lagos',
    });
    // Leaving a field out keeps it; an empty string removes it.
    await patch({ name: 'Ada Okafor' }).expect(200);
    expect((await read(agent)).headline).toBe('Frontend engineer');
    await patch({ name: 'Ada Okafor', headline: '' }).expect(200);
    expect((await read(agent)).headline).toBe('');
  });

  it('saves notification choices one switch at a time', async () => {
    const agent = await signIn();
    const patch = (body: object) => agent.patch('/v1/account/preferences').set(HEADERS).send(body);
    expect((await read(agent)).notifications).toEqual({
      courseUpdates: true,
      liveClasses: true,
      assignmentFeedback: true,
      productNews: false,
    });
    await patch({ notifications: {} }).expect(400);
    await patch({ notifications: { productNews: 'yes' } }).expect(400);
    await patch({ notifications: { everything: true } }).expect(400);
    await patch({ notifications: { productNews: true, liveClasses: false } }).expect(200);
    await patch({ notifications: { courseUpdates: false } }).expect(200);
    expect((await read(agent)).notifications).toEqual({
      courseUpdates: false,
      liveClasses: false,
      assignmentFeedback: true,
      productNews: true,
    });
    await request(app).patch('/v1/account/preferences').set(HEADERS).send({}).expect(401);
  });

  it('connects and disconnects GitHub without ever locking the user out', async () => {
    const agent = await signIn();
    const ada = await User.findOne({ email: 'ada@example.com' }).lean();
    const id = String(ada?._id);
    await linkProvider(id, 'github', {
      providerId: '4242',
      email: 'ada@example.com',
      emailVerified: true,
      name: 'Ada',
      username: 'ada-codes',
    });
    // Linking the same identity again changes nothing.
    await linkProvider(id, 'github', {
      providerId: '4242',
      email: 'ada@example.com',
      emailVerified: true,
      name: 'Ada',
    });
    expect((await read(agent)).connections).toEqual([
      { provider: 'github', username: 'ada-codes' },
    ]);

    // Someone else's GitHub cannot be attached to a second account.
    const other = await User.create({ name: 'Bola', email: 'bola@example.com' });
    await expect(
      linkProvider(other._id.toString(), 'github', {
        providerId: '4242',
        email: 'bola@example.com',
        emailVerified: true,
        name: 'Bola',
      }),
    ).rejects.toMatchObject({ status: 409 });

    await agent.delete('/v1/account/connections/gitlab').set(HEADERS).expect(400);
    await agent.delete('/v1/account/connections/google').set(HEADERS).expect(404);
    await agent.delete('/v1/account/connections/github').set(HEADERS).expect(200);
    expect((await read(agent)).connections).toEqual([]);

    // With no password and no other provider, the last way in stays.
    await linkProvider(other._id.toString(), 'github', {
      providerId: '4242',
      email: 'bola@example.com',
      emailVerified: true,
      name: 'Bola',
    });
    await expect(disconnectProvider(other._id.toString(), 'github')).rejects.toMatchObject({
      status: 400,
    });
  });
  it('starts the GitHub connect flow only for a signed-in user, to a safe return page', async () => {
    env.GITHUB_CLIENT_ID = 'test-client';
    env.GITHUB_CLIENT_SECRET = 'test-secret';

    const stranger = await request(app).get('/v1/auth/oauth/github?intent=link').expect(302);
    expect(stranger.headers.location).toContain('/login?next=%2Fsettings');

    const agent = await signIn();
    const flow = await agent
      .get('/v1/auth/oauth/github?intent=link&next=%2Finstructor%2Fsettings')
      .expect(302);
    expect(flow.headers.location).toContain('https://github.com/login/oauth/authorize');
    const cookie = String(flow.headers['set-cookie']);
    expect(cookie).toContain('nt_oauth=github.');
    expect(cookie).toContain(`.link.${Buffer.from('/instructor/settings').toString('base64url')}`);

    // An outside address is dropped rather than followed.
    const evil = await agent
      .get('/v1/auth/oauth/github?intent=link&next=%2F%2Fevil.example')
      .expect(302);
    expect(String(evil.headers['set-cookie'])).toMatch(/\.link\.;/);

    // A callback that does not match the flow goes back to settings with an error, not a crash.
    const failed = await agent.get('/v1/auth/oauth/github/callback?code=x&state=wrong').expect(302);
    expect(failed.headers.location).toContain('/settings?error=oauth#accounts');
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

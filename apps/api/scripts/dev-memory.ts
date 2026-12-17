/**
 * Runs the API on a throwaway in-memory MongoDB, with the catalogue and a sample learner.
 * For testing when Atlas cannot be reached. Everything is lost when it stops.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongo = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongo.getUri('nexatech');

const { connectDatabase } = await import('../src/config/db.js');
const { env, isProduction } = await import('../src/config/env.js');
const { createApp } = await import('../src/app.js');
const { seedDemo } = await import('./seed-demo.js');
const { seedStudio } = await import('./seed-studio.js');
const { seedAdmin } = await import('./seed-admin.js');
const { models } = await import('../src/models.js');
const { User } = await import('../src/modules/users/user.model.js');
const { LiveSession } = await import('../src/modules/live/liveSession.model.js');
const { hashPassword } = await import('../src/modules/auth/password.js');

if (isProduction) throw new Error('The in-memory database is for development only');
await connectDatabase(env.MONGODB_URI);
// Unique indexes are what stop doubles, so build them before anything is written.
await Promise.all(models.map((model) => model.init()));

const email = 'ada@example.com';
await seedDemo(email);
await User.updateOne(
  { email },
  { $set: { name: 'Ada Okafor', passwordHash: await hashPassword('Password1') } },
);
// So that signing in with Google as the site owner also shows a filled dashboard.
if (env.ADMIN_EMAIL) await seedDemo(env.ADMIN_EMAIL.toLowerCase());

// An instructor for the sample classes, with the next one already open to join.
const instructor = await User.create({
  email: 'instructor@example.com',
  name: 'Tunde Bello',
  role: 'INSTRUCTOR',
  emailVerifiedAt: new Date(),
  passwordHash: await hashPassword('Password1'),
});
await LiveSession.updateMany({}, { $set: { instructorId: instructor._id } });
await seedStudio(instructor._id);
await seedAdmin(await hashPassword('Password1'), instructor._id);
await LiveSession.updateOne(
  { title: 'State, hooks and forms' },
  { $set: { startsAt: new Date(Date.now() + 5 * 60_000) } },
);
createApp().listen(env.PORT, () => {
  process.stdout.write(
    `API on ${env.PORT} (in-memory). Learner: ${email}, instructor: instructor@example.com, admin: admin@example.com (Password1)\n`,
  );
});

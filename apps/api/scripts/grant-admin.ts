/**
 * The only way to create an administrator. Run it on the server, by someone who already has the
 * database credentials:
 *
 *   npm run admin:grant -w @nexatech/api -- person@example.com
 *   npm run admin:grant -w @nexatech/api -- person@example.com --reset-mfa
 */
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { AuditLog } from '../src/modules/audit/auditLog.model.js';
import { AdminMfa } from '../src/modules/auth/adminMfa.model.js';
import { AdminSession } from '../src/modules/auth/adminSession.model.js';
import { endAllSessions, resetSecondFactor } from '../src/modules/auth/index.js';
import { User } from '../src/modules/users/user.model.js';

const [email, flag] = process.argv.slice(2);
if (!email || (flag && flag !== '--reset-mfa')) {
  process.stderr.write('Usage: admin:grant -- <email> [--reset-mfa]\n');
  process.exit(1);
}

await connectDatabase(env.MONGODB_URI);
await Promise.all([AdminMfa.init(), AdminSession.init(), AuditLog.init()]);

const user = await User.findOne({ email: email.toLowerCase(), deletedAt: null });
if (!user?.emailVerifiedAt) {
  process.stderr.write('No account with a verified email uses that address. Sign up first.\n');
  await disconnectDatabase();
  process.exit(1);
}
user.role = 'ADMIN';
await user.save();
if (flag) await resetSecondFactor(user._id.toString());
await endAllSessions(user._id.toString());
process.stdout.write(
  `${user.email} is an administrator${flag ? ' and must set up two-step sign-in again' : ''}.\n`,
);
await disconnectDatabase();

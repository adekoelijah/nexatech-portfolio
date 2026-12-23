import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { configuredProviders } from './modules/auth/oauth.service.js';

await connectDatabase(env.MONGODB_URI);

const server = createApp().listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info(`API listening on port ${env.PORT}`);
});

for (const [name, ready] of Object.entries(configuredProviders())) {
  if (ready) logger.info(`${name} sign-in is enabled`);
  else logger.warn(`${name} sign-in is disabled: set its client ID and secret to enable it`);
}

let closing = false;

function shutdown(signal: string): void {
  if (closing) return;
  closing = true;
  logger.info(`${signal} received, shutting down`);
  const forceExit = setTimeout(() => process.exit(1), 10_000);
  forceExit.unref();
  server.close(() => {
    void disconnectDatabase().finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

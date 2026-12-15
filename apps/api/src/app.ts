import { randomUUID } from 'node:crypto';

import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';

import { env, isProduction } from './config/env.js';
import { logger } from './config/logger.js';
import { AppError } from './lib/errors.js';
import { requireCsrfHeader } from './middleware/csrf.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createRouter } from './routes.js';

export function createApp(): Express {
  const app = express();

  // One proxy hop in production (Render, Railway, Fly), so `req.ip` is the client's address.
  if (isProduction) app.set('trust proxy', 1);

  app.use(
    pinoHttp({
      logger,
      genReqId: () => randomUUID(),
      serializers: {
        // Query strings carry one-time tokens and OAuth codes, and headers carry cookies.
        req: (req: { id: string; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          path: req.url.split('?')[0],
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN.replace(/\/$/, ''), credentials: true }));
  app.use(cookieParser());
  app.use(requireCsrfHeader);
  app.use(express.json({ limit: '100kb' }));

  app.use('/v1', createRouter());

  app.use(() => {
    throw new AppError(404, 'NOT_FOUND', 'Not found');
  });
  app.use(errorHandler);

  return app;
}

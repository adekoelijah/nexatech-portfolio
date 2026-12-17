import { raw, Router, type Request } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import * as controller from './live.controller.js';

const byUser = (req: Request) => req.user?.id ?? '';

export function createLiveRouter(): Router {
  const router = Router();
  const tokenLimit = rateLimit({ name: 'live-token', limit: 20, window: '1 m', key: byUser });
  const actionLimit = rateLimit({ name: 'live-action', limit: 90, window: '1 m', key: byUser });

  router.post('/webhooks/livekit', raw({ type: () => true, limit: '200kb' }), controller.webhook);

  const live = Router();
  live.use(authenticate);
  live.get('/teaching', controller.teaching);
  live.get('/sessions/:id', controller.get);
  live.post('/sessions/:id/token', tokenLimit, controller.token);
  live.post('/sessions/:id/hand', actionLimit, controller.hand);
  live.post('/sessions/:id/hands/lower', actionLimit, controller.lowerHands);
  live.post('/sessions/:id/participants/:userId/mute', actionLimit, controller.mute);
  live.delete('/sessions/:id/participants/:userId', actionLimit, controller.remove);
  live.post('/sessions/:id/recording', actionLimit, controller.recording);
  live.post('/sessions/:id/end', actionLimit, controller.end);
  router.use('/live', live);

  return router;
}

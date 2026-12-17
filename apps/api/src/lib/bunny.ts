import { createHash } from 'node:crypto';

import { env, isProduction } from '../config/env.js';
import { notConfigured } from './errors.js';

/** How long a playback link works. Long enough to watch one lesson, short enough to be useless shared. */
export const PLAYBACK_TTL_SECONDS = 4 * 60 * 60;

/** Highest quality first. Needs "MP4 fallback" switched on in the Bunny library. */
const QUALITIES = ['720p', '480p', '360p'] as const;

export interface PlaybackSource {
  label: string;
  url: string;
}

/**
 * Signed links to a lesson's video on Bunny Stream, one per quality. They are plain MP4 files, so
 * every browser plays them without extra code. The signature covers the video's folder, so it
 * works for every quality until it expires, and for nothing else.
 *
 * Bunny CDN token authentication, written from its documentation and not yet run against a real
 * Bunny library: check it once with a test video before launch.
 */
export function signedPlaybackUrl(
  videoId: string,
  now = new Date(),
): { sources: PlaybackSource[]; expiresAt: Date } {
  const expiresAt = new Date(now.getTime() + PLAYBACK_TTL_SECONDS * 1000);

  // Development only: a lesson may point at any https video while Bunny is not set up.
  if (!env.BUNNY_STREAM_HOST || !env.BUNNY_STREAM_TOKEN_KEY) {
    if (!isProduction && /^https:\/\/[^\s]+$/.test(videoId)) {
      return { sources: [{ label: 'Auto', url: videoId }], expiresAt };
    }
    throw notConfigured('Video streaming');
  }

  const expires = Math.floor(expiresAt.getTime() / 1000);
  const folder = `/${videoId}/`;
  const token = createHash('sha256')
    .update(`${env.BUNNY_STREAM_TOKEN_KEY}${folder}${expires}token_path=${folder}`)
    .digest('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
  const query = new URLSearchParams({ token, token_path: folder, expires: String(expires) });
  return {
    sources: QUALITIES.map((label) => ({
      label,
      url: `https://${env.BUNNY_STREAM_HOST}${folder}play_${label}.mp4?${query.toString()}`,
    })),
    expiresAt,
  };
}

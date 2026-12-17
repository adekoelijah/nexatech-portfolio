import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    // One throwaway database at a time, and room for it to start.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
    env: {
      LIVEKIT_URL: 'ws://localhost:7880',
      LIVEKIT_API_KEY: 'test-key',
      LIVEKIT_API_SECRET: 'test-livekit-secret-0123456789abcdef',
      NODE_ENV: 'test',
      WEB_ORIGIN: 'http://localhost:3000',
      MONGODB_URI: 'mongodb://replaced-by-the-test',
      JWT_ACCESS_SECRET: 'test-access-secret-not-used-anywhere-else',
      REFRESH_TOKEN_PEPPER: 'test-refresh-pepper-not-used-anywhere-else',
      // Small enough to download quickly, new enough for the driver.
      MONGOMS_VERSION: '4.4.29',
    },
  },
});

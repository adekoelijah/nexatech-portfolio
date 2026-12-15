import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { models } from '../src/models.js';

/** Create in Atlas: your cluster > Atlas Search > Create index, on the `courses` collection. */
const coursesSearchIndex = {
  name: 'courses_search',
  definition: {
    mappings: {
      dynamic: false,
      fields: {
        title: { type: 'string' },
        summary: { type: 'string' },
        outcomes: { type: 'string' },
        trackName: { type: 'string' },
        status: { type: 'token' },
      },
    },
  },
};

await connectDatabase(env.MONGODB_URI);
try {
  for (const model of models) {
    const dropped = await model.syncIndexes();
    process.stdout.write(
      `${model.modelName}: synced${dropped.length ? `, dropped ${dropped.join(', ')}` : ''}\n`,
    );
  }
  process.stdout.write(
    `\nAtlas Search index to create:\n${JSON.stringify(coursesSearchIndex, null, 2)}\n`,
  );
} finally {
  await disconnectDatabase();
}

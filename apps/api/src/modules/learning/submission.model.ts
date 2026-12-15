import { SUBMISSION_STATUSES } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const submissionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: Schema.Types.ObjectId, required: true },
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    repoUrl: { type: String, required: true },
    liveUrl: String,
    status: { type: String, enum: SUBMISSION_STATUSES, required: true, default: 'SUBMITTED' },
    feedback: String,
    gradedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    gradedAt: Date,
  },
  schemaOptions,
);

submissionSchema.index({ instructorId: 1, status: 1, createdAt: 1 });
submissionSchema.index({ userId: 1, lessonId: 1 });

export const Submission = model('Submission', submissionSchema);

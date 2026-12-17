import { createHmac } from 'node:crypto';

import type { Request } from 'express';

import { env } from '../../config/env.js';
import { AuditLog } from './auditLog.model.js';

export interface AuditEvent {
  action: string;
  targetKind: string;
  targetId: string;
  /** Plain words. Never a secret, a code or a full account number. */
  detail?: string;
}

interface Entry {
  seq: number;
  actorId: unknown;
  action: string;
  targetKind: string;
  targetId: string;
  detail?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  at: Date;
  prevHash?: string | null;
}

/** Keyed, so someone who can edit the database still cannot recompute the chain. */
const sign = (e: Entry) =>
  createHmac('sha256', `audit:${env.REFRESH_TOKEN_PEPPER}`)
    .update(
      JSON.stringify([
        e.seq,
        String(e.actorId),
        e.action,
        e.targetKind,
        e.targetId,
        e.detail ?? '',
        e.ip ?? '',
        e.userAgent ?? '',
        e.at.toISOString(),
        e.prevHash ?? '',
      ]),
    )
    .digest('hex');

const isDuplicate = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

export async function recordAudit(req: Request, actorId: string, event: AuditEvent): Promise<void> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const last = await AuditLog.findOne().sort({ seq: -1 }).select('seq hash').lean();
    const entry = {
      ...event,
      seq: (last?.seq ?? 0) + 1,
      actorId,
      detail: event.detail ?? '',
      ip: req.ip ?? '',
      userAgent: req.get('user-agent')?.slice(0, 200) ?? '',
      at: new Date(),
      prevHash: last?.hash ?? '',
    };
    try {
      await AuditLog.create({ ...entry, hash: sign(entry) });
      return;
    } catch (error) {
      // Another entry took this position first: try again behind it.
      if (!isDuplicate(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 20));
    }
  }
  throw new Error('Could not write the audit log');
}

export async function readAudit(page: number, pageSize: number) {
  const [entries, total] = await Promise.all([
    AuditLog.find()
      .sort({ seq: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    AuditLog.countDocuments(),
  ]);
  return { entries, total };
}

/** Walks the whole chain. A missing, reordered or edited entry breaks it. */
export async function isAuditIntact(): Promise<boolean> {
  let seq = 0;
  let prevHash = '';
  for await (const entry of AuditLog.find().sort({ seq: 1 }).lean().cursor()) {
    seq += 1;
    if (entry.seq !== seq || (entry.prevHash ?? '') !== prevHash || sign(entry) !== entry.hash) {
      return false;
    }
    prevHash = entry.hash;
  }
  return true;
}

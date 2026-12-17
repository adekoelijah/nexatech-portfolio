/** The few Paystack calls the admin area makes. Amounts are in kobo. */
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError, notConfigured } from './errors.js';

export const isPaystackConfigured = () => Boolean(env.PAYSTACK_SECRET_KEY);

async function call<T>(path: string, body: Record<string, unknown>): Promise<T> {
  if (!env.PAYSTACK_SECRET_KEY) throw notConfigured('Paystack');
  const failed = new AppError(502, 'INTERNAL_ERROR', 'Paystack did not accept the request');
  let response: Response;
  try {
    response = await fetch(`https://api.paystack.co${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    logger.error({ path, err: error }, 'Paystack could not be reached');
    throw failed;
  }
  const result = (await response.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: T;
  } | null;
  if (!response.ok || !result?.status || !result.data) {
    // The request body holds an account number, so only the reply's message is logged.
    logger.error({ path, status: response.status, reply: result?.message }, 'Paystack refused');
    throw failed;
  }
  return result.data;
}

export async function createSubaccount(input: {
  businessName: string;
  bankCode: string;
  accountNumber: string;
  /** The share the platform keeps. */
  commissionBps: number;
}): Promise<string> {
  const data = await call<{ subaccount_code: string }>('/subaccount', {
    business_name: input.businessName,
    settlement_bank: input.bankCode,
    account_number: input.accountNumber,
    percentage_charge: input.commissionBps / 100,
  });
  return data.subaccount_code;
}

export async function refundTransaction(reference: string): Promise<void> {
  await call('/refund', { transaction: reference });
}

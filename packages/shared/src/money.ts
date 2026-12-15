import type { Currency } from './enums.js';

/** All amounts are integers in the minor unit: kobo for NGN, cents for USD. */

const BASIS_POINTS = 10_000;
const MINOR_PER_MAJOR = 100;

function assertMinor(amount: number): void {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(`Amount must be a non-negative integer in minor units, got ${amount}`);
  }
}

/** Converts a major-unit amount (e.g. naira) with at most two decimals to minor units. */
export function toMinor(major: number): number {
  const minor = Math.round(major * MINOR_PER_MAJOR);
  if (Math.abs(minor - major * MINOR_PER_MAJOR) > 1e-6) {
    throw new RangeError(`Amount has more than two decimal places: ${major}`);
  }
  assertMinor(minor);
  return minor;
}

/** Share of an amount in basis points (2000 = 20%), rounded to the nearest minor unit. */
export function shareOf(amount: number, bps: number): number {
  assertMinor(amount);
  if (!Number.isInteger(bps) || bps < 0 || bps > BASIS_POINTS) {
    throw new RangeError(`Basis points must be an integer from 0 to 10000, got ${bps}`);
  }
  return Math.round((amount * bps) / BASIS_POINTS);
}

/** Splits an amount so that commission and remainder always add up to the original. */
export function splitAmount(amount: number, commissionBps: number) {
  const commission = shareOf(amount, commissionBps);
  return { commission, remainder: amount - commission };
}

export function applyPercentOff(amount: number, percentOff: number): number {
  if (!Number.isInteger(percentOff) || percentOff < 0 || percentOff > 100) {
    throw new RangeError(`Percent off must be an integer from 0 to 100, got ${percentOff}`);
  }
  return amount - shareOf(amount, percentOff * 100);
}

export function formatMoney(amount: number, currency: Currency): string {
  assertMinor(amount);
  const hasMinor = amount % MINOR_PER_MAJOR !== 0;
  return new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: hasMinor ? 2 : 0,
    maximumFractionDigits: hasMinor ? 2 : 0,
  }).format(amount / MINOR_PER_MAJOR);
}

import { describe, expect, it } from 'vitest';

import {
  applyPercentOff,
  formatMoney,
  loginSchema,
  shareOf,
  signupSchema,
  splitAmount,
  toMinor,
} from '../src/index.js';

describe('money', () => {
  it('converts major units to integer minor units', () => {
    expect(toMinor(1500.5)).toBe(150_050);
    expect(toMinor(0.29)).toBe(29);
  });

  it('rejects fractions of a minor unit and negatives', () => {
    expect(() => toMinor(1.005)).toThrow(RangeError);
    expect(() => toMinor(-1)).toThrow(RangeError);
    expect(() => shareOf(10.5, 100)).toThrow(RangeError);
    expect(() => shareOf(100, 10_001)).toThrow(RangeError);
  });

  it('splits without losing a kobo', () => {
    const { commission, remainder } = splitAmount(999_999, 2000);
    expect(commission).toBe(200_000);
    expect(commission + remainder).toBe(999_999);
  });

  it('applies a percentage discount', () => {
    expect(applyPercentOff(5_000_000, 25)).toBe(3_750_000);
    expect(applyPercentOff(100, 100)).toBe(0);
  });

  it('formats naira', () => {
    expect(formatMoney(4_500_000, 'NGN')).toBe('₦45,000');
    expect(formatMoney(150_050, 'NGN')).toBe('₦1,500.50');
  });
});

describe('auth schemas', () => {
  const valid = {
    name: 'Ada Obi',
    email: ' Ada@Example.com ',
    password: 'password1',
    intent: 'learn',
  };

  it('normalises the email', () => {
    expect(signupSchema.parse(valid).email).toBe('ada@example.com');
  });

  it('requires a number in new passwords', () => {
    expect(signupSchema.safeParse({ ...valid, password: 'passwords' }).success).toBe(false);
  });

  it('rejects unknown keys and operator objects', () => {
    expect(signupSchema.safeParse({ ...valid, role: 'ADMIN' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: { $gt: '' }, password: 'x' }).success).toBe(false);
  });
});

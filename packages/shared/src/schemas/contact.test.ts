import { describe, expect, it } from 'vitest';

import { contactSchema } from './contact.js';

const valid = {
  kind: 'WEB_APP',
  name: 'Ada Okafor',
  email: 'Ada@Company.com',
  budget: 'Not sure yet',
  message: 'I need a booking system for my driving school.',
};

describe('contactSchema', () => {
  it('accepts a complete message and lower-cases the email', () => {
    const result = contactSchema.parse(valid);
    expect(result.email).toBe('ada@company.com');
  });

  it('reports each problem on its own field', () => {
    const result = contactSchema.safeParse({ ...valid, name: '', email: 'nope', message: 'hi' });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'message']));
  });

  it('rejects an unknown kind, an unknown budget and extra fields', () => {
    expect(contactSchema.safeParse({ ...valid, kind: 'SPAM' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, budget: 'free' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, role: 'ADMIN' }).success).toBe(false);
  });

  it('caps the message length', () => {
    expect(contactSchema.safeParse({ ...valid, message: 'x'.repeat(5001) }).success).toBe(false);
  });
});

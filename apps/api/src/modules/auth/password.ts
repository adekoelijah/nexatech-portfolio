import argon2 from 'argon2';

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

// Verified against when there is no account, so response time does not reveal which emails exist.
const decoyHash = hashPassword('decoy-password-1');

export async function verifyPassword(
  hash: string | null | undefined,
  password: string,
): Promise<boolean> {
  const matches = await argon2.verify(hash ?? (await decoyHash), password);
  return Boolean(hash) && matches;
}

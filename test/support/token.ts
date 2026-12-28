import { Buffer } from 'node:buffer';

// A JWT with the given claims and signature, for the proofs of the token form of a rule.
export function jwt(claims: Record<string, unknown>, signature = 'sig'): string {
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${part({ alg: 'HS256', typ: 'JWT' })}.${part(claims)}.${signature}`;
}

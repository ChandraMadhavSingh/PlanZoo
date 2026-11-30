import * as crypto from 'crypto';

/**
 * Generates collision-resistant identifiers combining a readable prefix,
 * millisecond timestamp in base36, and 40 bits of CSPRNG entropy.
 */
export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}`;
}

import crypto from 'node:crypto';

/**
 * Hash a password using scrypt with a random or provided salt
 */
export function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

/**
 * Verify a password against stored salt and hash using timing-safe comparison
 */
export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

/**
 * Sign a token ID with HMAC-SHA256
 */
export function signToken(tokenId: string, secret: string): string {
  const sig = crypto.createHmac('sha256', secret).update(tokenId).digest('hex');
  return `${tokenId}.${sig}`;
}

/**
 * Verify token signature and return tokenId if valid, null otherwise
 */
export function verifyTokenSignature(bearerToken: string, secret: string): string | null {
  const dotIdx = bearerToken.indexOf('.');
  if (dotIdx <= 0) return null;
  const tokenId = bearerToken.slice(0, dotIdx);
  const sig = bearerToken.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', secret).update(tokenId).digest('hex');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return tokenId;
}

/**
 * Generate a random UUID v4
 */
export function generateTokenId(): string {
  return crypto.randomUUID();
}

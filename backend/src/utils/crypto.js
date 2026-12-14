import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

const BCRYPT_COST = 12;

/**
 * Hashes a user password with bcrypt (cost 12). Plaintext is never stored.
 */
export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

/**
 * Verifies a plaintext password against a stored bcrypt hash.
 */
export async function verifyPassword(plainPassword, passwordHash) {
  if (!passwordHash) return false;
  return bcrypt.compare(plainPassword, passwordHash);
}

/**
 * Generates a cryptographically secure 6-digit numeric OTP.
 */
export function generateNumericOtp(digits = 6) {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}

/**
 * Hashes an OTP with HMAC-SHA256 + server-side pepper bound to mobile + purpose.
 */
export function hashOtp(mobile, purpose, otp) {
  return crypto
    .createHmac('sha256', env.OTP_PEPPER)
    .update(`${mobile}:${purpose}:${otp}`)
    .digest('hex');
}

/**
 * Constant-time OTP verification to prevent timing attacks.
 */
export function verifyOtpHash(mobile, purpose, candidateOtp, storedHash) {
  const candidateHash = hashOtp(mobile, purpose, candidateOtp);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

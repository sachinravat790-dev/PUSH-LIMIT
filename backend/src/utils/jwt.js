import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';
const RESET_TTL = '10m';
const GUEST_CHECKOUT_TTL = '15m';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      tv: user.tokenVersion,
      role: user.role,
      mv: Boolean(user.isMobileVerified),
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TTL, issuer: 'push-limit', audience: 'push-limit-buyer' }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      tv: user.tokenVersion,
      type: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TTL, issuer: 'push-limit', audience: 'push-limit-buyer' }
  );
}

export function signPasswordResetToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      tv: user.tokenVersion,
      type: 'password_reset',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: RESET_TTL, issuer: 'push-limit', audience: 'push-limit-buyer' }
  );
}

export function signGuestCheckoutToken(mobile) {
  return jwt.sign(
    {
      mobile,
      mv: true,
      type: 'guest_checkout',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: GUEST_CHECKOUT_TTL, issuer: 'push-limit', audience: 'push-limit-buyer' }
  );
}

export function verifyAccessSecretToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: 'push-limit',
    audience: 'push-limit-buyer',
  });
}

export function verifyRefreshSecretToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, {
    issuer: 'push-limit',
    audience: 'push-limit-buyer',
  });
}

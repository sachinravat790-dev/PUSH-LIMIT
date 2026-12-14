import { User } from '../models/index.js';
import { verifyAccessSecretToken } from '../utils/jwt.js';
import { AppError } from './errorHandler.js';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

/**
 * Verifies JWT access token, active account status, and tokenVersion revocation.
 */
export async function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(401, 'Authentication required', 'AUTH_REQUIRED');
    }

    let payload;
    try {
      payload = verifyAccessSecretToken(token);
    } catch {
      throw new AppError(401, 'Invalid or expired access token', 'INVALID_TOKEN');
    }

    if (payload.type !== 'access' || !payload.sub) {
      throw new AppError(401, 'Invalid token type', 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.sub);
    if (!user || user.isDeleted) {
      throw new AppError(401, 'Account not found or deactivated', 'USER_NOT_FOUND');
    }

    if (user.tokenVersion !== payload.tv) {
      throw new AppError(401, 'Session expired. Please login again.', 'TOKEN_REVOKED');
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Enforces verified mobile status on sensitive buyer operations (e.g. orders, COD).
 */
export function requireVerifiedMobile(req, _res, next) {
  if (!req.user?.isMobileVerified) {
    return next(
      new AppError(403, 'Mobile OTP verification is required', 'MOBILE_NOT_VERIFIED')
    );
  }
  return next();
}

/**
 * Allows either an authenticated mobile-verified buyer OR a verified guest OTP checkout token.
 */
export async function requireBuyerOrGuestOtp(req, res, next) {
  const bearer = extractBearerToken(req);
  if (bearer) {
    return requireAuth(req, res, (err) => {
      if (err) return next(err);
      return requireVerifiedMobile(req, res, next);
    });
  }

  const guestToken = req.headers['x-guest-otp-token'];
  if (!guestToken || typeof guestToken !== 'string') {
    return next(
      new AppError(
        401,
        'Login or mobile OTP verification required before placing order',
        'VERIFICATION_REQUIRED'
      )
    );
  }

  try {
    const payload = verifyAccessSecretToken(guestToken.trim());
    if (payload.type !== 'guest_checkout' || !payload.mv || !payload.mobile) {
      throw new AppError(401, 'Invalid guest verification token', 'INVALID_GUEST_TOKEN');
    }
    req.guestCheckout = {
      mobile: payload.mobile,
      isMobileVerified: true,
    };
    return next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(
      new AppError(401, 'Guest OTP verification expired. Please re-verify.', 'INVALID_GUEST_TOKEN')
    );
  }
}

/**
 * Attaches req.user when a valid Bearer token is present, without failing guest requests.
 */
export async function attachOptionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }
  try {
    const payload = verifyAccessSecretToken(token);
    if (payload.type === 'access' && payload.sub) {
      const user = await User.findById(payload.sub);
      if (user && !user.isDeleted && user.tokenVersion === payload.tv) {
        req.user = user;
      }
    }
  } catch {
    // Proceed as unauthenticated guest
  }
  return next();
}

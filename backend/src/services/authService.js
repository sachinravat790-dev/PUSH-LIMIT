import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { User } from '../models/index.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';
import {
  signAccessToken,
  signGuestCheckoutToken,
  signPasswordResetToken,
  signRefreshToken,
  verifyAccessSecretToken,
  verifyRefreshSecretToken,
} from '../utils/jwt.js';
import { verifyOtpCode } from './otpService.js';

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

function issueSession(user) {
  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
    user: user.toJSON(),
  };
}

/**
 * Completes OTP verification for signup, login, guest checkout, COD check, or password reset.
 */
export async function verifyOtpAndAuthenticate({
  mobile,
  purpose,
  otp,
  name,
  email,
  password,
}) {
  await verifyOtpCode({ mobile, purpose, otp });

  if (purpose === 'guest_checkout' || purpose === 'cod_verify') {
    return {
      kind: 'guest_verified',
      mobile,
      isMobileVerified: true,
      guestOtpToken: signGuestCheckoutToken(mobile),
    };
  }

  if (purpose === 'password_reset') {
    const user = await User.findOne({ mobile, isDeleted: false });
    if (!user) {
      throw new AppError(404, 'Account not found', 'USER_NOT_FOUND');
    }
    return {
      kind: 'password_reset',
      resetToken: signPasswordResetToken(user),
    };
  }

  if (purpose === 'signup') {
    if (!name || name.trim().length < 2) {
      throw new AppError(400, 'Name is required for signup', 'NAME_REQUIRED');
    }

    const existingMobile = await User.findOne({ mobile, isDeleted: false }).select('_id');
    if (existingMobile) {
      throw new AppError(409, 'Mobile number already registered. Please login.', 'MOBILE_EXISTS');
    }

    if (email) {
      const existingEmail = await User.findOne({
        email: email.toLowerCase(),
        isDeleted: false,
      }).select('_id');
      if (existingEmail) {
        throw new AppError(409, 'Email address already in use.', 'EMAIL_EXISTS');
      }
    }

    const passwordHash = password ? await hashPassword(password) : undefined;
    const user = await User.create({
      name: name.trim(),
      mobile,
      ...(email ? { email: email.toLowerCase().trim() } : {}),
      ...(passwordHash ? { passwordHash } : {}),
      authProvider: 'mobile_otp',
      isMobileVerified: true,
    });

    return { kind: 'session', ...issueSession(user) };
  }

  // purpose === 'login'
  const user = await User.findOne({ mobile, isDeleted: false });
  if (!user) {
    throw new AppError(404, 'No account found with this mobile number', 'USER_NOT_FOUND');
  }

  if (!user.isMobileVerified) {
    user.isMobileVerified = true;
  }
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  return { kind: 'session', ...issueSession(user) };
}

/**
 * Authenticates a buyer with email or mobile + password, enforcing brute-force lockout.
 */
export async function loginWithPassword({ identifier, password }) {
  const cleanId = identifier.trim();
  const query = INDIAN_MOBILE_REGEX.test(cleanId)
    ? { mobile: cleanId, isDeleted: false }
    : { email: cleanId.toLowerCase(), isDeleted: false };

  const user = await User.findOne(query).select(
    '+passwordHash +failedLoginAttempts +lockUntil'
  );

  if (!user) {
    throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    const minutesLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
    throw new AppError(
      423,
      `Account temporarily locked. Try again in ${minutesLeft} minute(s).`,
      'ACCOUNT_LOCKED'
    );
  }

  if (!user.passwordHash) {
    throw new AppError(
      400,
      'Password login is not enabled on this account. Use Mobile OTP or Forgot Password.',
      'PASSWORD_NOT_SET'
    );
  }

  const isMatch = await verifyPassword(password, user.passwordHash);
  if (!isMatch) {
    const nextFailures = (user.failedLoginAttempts || 0) + 1;
    user.failedLoginAttempts = nextFailures;
    if (nextFailures >= MAX_FAILED_LOGINS) {
      user.lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
    }
    await user.save();
    throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  return issueSession(user);
}

/**
 * Resets password using a single-use resetToken and revokes all active sessions.
 */
export async function resetPasswordWithToken({ resetToken, newPassword }) {
  let payload;
  try {
    payload = verifyAccessSecretToken(resetToken);
  } catch {
    throw new AppError(401, 'Reset token is invalid or expired', 'INVALID_RESET_TOKEN');
  }

  if (payload.type !== 'password_reset' || !payload.sub) {
    throw new AppError(401, 'Invalid reset token', 'INVALID_RESET_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.isDeleted || user.tokenVersion !== payload.tv) {
    throw new AppError(401, 'Reset token already used or expired', 'TOKEN_REVOKED');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.tokenVersion += 1;
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  return { message: 'Password updated successfully. Please login with your new password.' };
}

/**
 * Rotates refresh token and issues a new access token if tokenVersion still matches.
 */
export async function refreshUserSession(refreshToken) {
  if (!refreshToken) {
    throw new AppError(401, 'Refresh token missing', 'NO_REFRESH_TOKEN');
  }

  let payload;
  try {
    payload = verifyRefreshSecretToken(refreshToken);
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    throw new AppError(401, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.isDeleted || user.tokenVersion !== payload.tv) {
    throw new AppError(401, 'Session revoked. Please login again.', 'TOKEN_REVOKED');
  }

  return issueSession(user);
}

/**
 * Revokes all issued access & refresh tokens by bumping tokenVersion.
 */
export async function revokeUserSessions(userId) {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
}

/**
 * Verifies a Google ID token against GOOGLE_CLIENT_ID and links/authenticates buyer.
 */
export async function authenticateWithGoogle({ idToken, guestOtpToken }) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError(
      501,
      'Google Login is not configured yet (set GOOGLE_CLIENT_ID in .env).',
      'GOOGLE_NOT_CONFIGURED'
    );
  }

  const verifyRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );
  if (!verifyRes.ok) {
    throw new AppError(401, 'Invalid Google ID token', 'INVALID_GOOGLE_TOKEN');
  }

  const googleData = await verifyRes.json();
  if (
    googleData.aud !== env.GOOGLE_CLIENT_ID ||
    googleData.email_verified !== 'true' ||
    !googleData.sub ||
    !googleData.email
  ) {
    throw new AppError(401, 'Google token verification failed', 'INVALID_GOOGLE_TOKEN');
  }

  const email = googleData.email.toLowerCase();
  let user = await User.findOne({
    $or: [{ googleId: googleData.sub }, { email }],
    isDeleted: false,
  }).select('+googleId');

  if (user) {
    if (!user.googleId) {
      user.googleId = googleData.sub;
    }
    if (googleData.picture && !user.avatarUrl) {
      user.avatarUrl = googleData.picture;
    }
    await user.save();
    return { kind: 'session', ...issueSession(user) };
  }

  // New buyer via Google must bind a verified Indian mobile number (Rule: anti-fake orders)
  if (!guestOtpToken) {
    return {
      kind: 'requires_mobile_verification',
      prefill: {
        name: googleData.name || 'Push Limit Buyer',
        email,
      },
    };
  }

  let otpPayload;
  try {
    otpPayload = verifyAccessSecretToken(guestOtpToken);
  } catch {
    throw new AppError(401, 'Mobile OTP proof expired', 'INVALID_GUEST_TOKEN');
  }

  if (otpPayload.type !== 'guest_checkout' || !otpPayload.mv || !otpPayload.mobile) {
    throw new AppError(401, 'Invalid mobile verification proof', 'INVALID_GUEST_TOKEN');
  }

  const existingMobile = await User.findOne({
    mobile: otpPayload.mobile,
    isDeleted: false,
  }).select('_id');
  if (existingMobile) {
    throw new AppError(
      409,
      'This mobile number is already linked to another account',
      'MOBILE_EXISTS'
    );
  }

  user = await User.create({
    name: (googleData.name || 'Push Limit Buyer').slice(0, 80),
    mobile: otpPayload.mobile,
    email,
    googleId: googleData.sub,
    avatarUrl: googleData.picture,
    authProvider: 'google',
    isMobileVerified: true,
  });

  return { kind: 'session', ...issueSession(user) };
}

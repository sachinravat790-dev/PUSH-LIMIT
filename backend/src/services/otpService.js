import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Otp, User } from '../models/index.js';
import { generateNumericOtp, hashOtp, verifyOtpHash } from '../utils/crypto.js';
import { sendOtpSms } from './notificationService.js';

export const OTP_TTL_MS = 5 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 30 * 1000;
export const MAX_VERIFY_ATTEMPTS = 3;
export const MAX_RESENDS_PER_WINDOW = 5;

/**
 * Generates and stores a hashed 6-digit OTP with 30s resend cooldown and anti-bombing cap.
 */
export async function sendOtp({ mobile, purpose }) {
  if (purpose === 'signup') {
    const existing = await User.findOne({ mobile, isDeleted: false }).select('_id');
    if (existing) {
      throw new AppError(409, 'Mobile number already registered. Please login.', 'MOBILE_EXISTS');
    }
  } else if (purpose === 'login' || purpose === 'password_reset') {
    const existing = await User.findOne({ mobile, isDeleted: false }).select('_id');
    if (!existing) {
      throw new AppError(404, 'No account found with this mobile number.', 'USER_NOT_FOUND');
    }
  }

  const now = new Date();
  const existingOtp = await Otp.findOne({ mobile, purpose });
  let nextResendCount = 0;

  if (existingOtp && existingOtp.expiresAt > now) {
    const elapsedMs = now.getTime() - existingOtp.lastSentAt.getTime();
    if (elapsedMs < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      throw new AppError(
        429,
        `Please wait ${retryAfterSeconds}s before requesting another OTP`,
        'OTP_COOLDOWN'
      );
    }

    if (existingOtp.resendCount >= MAX_RESENDS_PER_WINDOW) {
      throw new AppError(
        429,
        'Maximum OTP resend limit reached. Please try again after 5 minutes.',
        'OTP_MAX_RESENDS'
      );
    }

    nextResendCount = existingOtp.resendCount + 1;
  }

  const otp = generateNumericOtp(6);
  const otpHash = hashOtp(mobile, purpose, otp);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  await Otp.findOneAndUpdate(
    { mobile, purpose },
    {
      $set: {
        otpHash,
        attempts: 0,
        resendCount: nextResendCount,
        lastSentAt: now,
        expiresAt,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  const smsDispatch = await sendOtpSms({ mobile, otp, purpose });

  const response = {
    mobile,
    purpose,
    provider: smsDispatch.provider,
    resendCooldownSeconds: RESEND_COOLDOWN_MS / 1000,
    expiresInSeconds: OTP_TTL_MS / 1000,
  };

  if (env.NODE_ENV !== 'production') {
    response.devOtp = otp;
  }

  return response;
}

/**
 * Verifies an OTP with constant-time comparison, 3-attempt lockout, and single-use burn.
 */
export async function verifyOtpCode({ mobile, purpose, otp }) {
  const record = await Otp.findOne({ mobile, purpose }).select('+otpHash');
  const now = new Date();

  if (!record || record.expiresAt <= now) {
    if (record) {
      await Otp.deleteOne({ _id: record._id });
    }
    throw new AppError(400, 'OTP expired or not requested', 'OTP_EXPIRED');
  }

  if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
    await Otp.deleteOne({ _id: record._id });
    throw new AppError(
      429,
      'Too many invalid OTP attempts. Please request a new OTP.',
      'OTP_LOCKED'
    );
  }

  const isMatch = verifyOtpHash(mobile, purpose, otp, record.otpHash);
  if (!isMatch) {
    const updatedAttempts = record.attempts + 1;
    if (updatedAttempts >= MAX_VERIFY_ATTEMPTS) {
      await Otp.deleteOne({ _id: record._id });
      throw new AppError(
        429,
        'Too many invalid OTP attempts. Please request a new OTP.',
        'OTP_LOCKED'
      );
    }

    record.attempts = updatedAttempts;
    await record.save();
    const remaining = MAX_VERIFY_ATTEMPTS - updatedAttempts;
    throw new AppError(
      400,
      `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      'INVALID_OTP'
    );
  }

  // Burn OTP immediately on success to prevent replay attacks
  await Otp.deleteOne({ _id: record._id });
  return { verified: true };
}

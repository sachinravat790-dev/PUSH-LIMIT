import mongoose from 'mongoose';

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

const otpSchema = new mongoose.Schema(
  {
    mobile: {
      type: String,
      required: true,
      trim: true,
      match: [INDIAN_MOBILE_REGEX, 'Invalid mobile number'],
    },
    purpose: {
      type: String,
      required: true,
      enum: ['login', 'signup', 'guest_checkout', 'password_reset', 'cod_verify'],
    },
    otpHash: {
      type: String,
      required: true,
      select: false,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    resendCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastSentAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

otpSchema.index({ mobile: 1, purpose: 1 }, { unique: true });
// Auto-purge expired OTP documents from MongoDB
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Otp = mongoose.model('Otp', otpSchema);

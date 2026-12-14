import mongoose from 'mongoose';

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      unique: true,
      trim: true,
      match: [INDIAN_MOBILE_REGEX, 'Enter a valid 10-digit Indian mobile number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true,
      match: [EMAIL_REGEX, 'Enter a valid email address'],
    },
    passwordHash: {
      type: String,
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['mobile_otp', 'email_password', 'google'],
      default: 'mobile_otp',
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
      select: false,
    },
    avatarUrl: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    isMobileVerified: {
      type: Boolean,
      default: false,
    },
    loyaltyPoints: {
      type: Number,
      default: 50,
      min: 0,
    },
    role: {
      type: String,
      enum: ['buyer'],
      default: 'buyer',
      immutable: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      default: null,
      select: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.googleId;
    delete ret.failedLoginAttempts;
    delete ret.lockUntil;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);

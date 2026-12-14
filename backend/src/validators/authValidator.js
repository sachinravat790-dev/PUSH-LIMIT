import { z } from 'zod';

const mobileSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const sendOtpSchema = z.object({
  mobile: mobileSchema,
  purpose: z.enum(['login', 'signup', 'guest_checkout', 'password_reset', 'cod_verify']),
});

export const verifyOtpSchema = z.object({
  mobile: mobileSchema,
  purpose: z.enum(['login', 'signup', 'guest_checkout', 'password_reset', 'cod_verify']),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit number'),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  email: z.string().trim().email('Enter a valid email address').optional(),
  password: strongPasswordSchema.optional(),
});

export const loginPasswordSchema = z.object({
  identifier: z.string().trim().min(3, 'Mobile or email is required').max(120),
  password: z.string().min(1, 'Password is required').max(72),
});

export const resetPasswordSchema = z.object({
  resetToken: z.string().min(10, 'Reset token is required'),
  newPassword: strongPasswordSchema,
});

export const googleLoginSchema = z.object({
  idToken: z.string().min(20, 'Google ID token is required'),
  guestOtpToken: z.string().min(10).optional(),
});

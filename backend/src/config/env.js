import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required')
    .refine(
      (uri) => uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://'
    ),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  OTP_PEPPER: z
    .string()
    .min(16, 'OTP_PEPPER must be at least 16 characters'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('strict'),
  RETURN_WINDOW_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  COD_MAX_AMOUNT_INR: z.coerce.number().positive().default(5000),
  MAX_DAILY_COD_ORDERS: z.coerce.number().int().min(1).max(20).default(3),
  PAYMENT_GATEWAY_SECRET: z.string().min(16).optional(),
  RAZORPAY_KEY_ID: z.string().trim().optional(),
  RAZORPAY_KEY_SECRET: z.string().trim().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().trim().optional(),
  SMS_PROVIDER: z.enum(['dev', 'msg91', 'twilio']).default('dev'),
  MSG91_AUTH_KEY: z.string().trim().optional(),
  MSG91_OTP_TEMPLATE_ID: z.string().trim().optional(),
  MSG91_ORDER_TEMPLATE_ID: z.string().trim().optional(),
  GOOGLE_CLIENT_ID: z.string().trim().optional(),
  GEMINI_API_KEY: z.string().trim().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (
  parsed.data.NODE_ENV === 'production' &&
  (parsed.data.JWT_ACCESS_SECRET.includes('pl_dev_') ||
    parsed.data.JWT_REFRESH_SECRET.includes('pl_dev_') ||
    parsed.data.OTP_PEPPER.includes('pl_dev_'))
) {
  console.error('❌ Production mode cannot use development default secrets.');
  process.exit(1);
}

export const env = Object.freeze(parsed.data);

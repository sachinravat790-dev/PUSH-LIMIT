import { z } from 'zod';

const indianMobileSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

const indianPincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian pincode');

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
    email: z.union([z.string().trim().email('Enter a valid email address'), z.literal('')]).optional(),
  })
  .refine((data) => data.name !== undefined || data.email !== undefined, {
    message: 'Provide at least one field to update',
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72).optional(),
  newPassword: strongPasswordSchema,
});

export const createAddressSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: indianMobileSchema,
  houseStreet: z.string().trim().min(5).max(250),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: indianPincodeSchema,
  type: z.enum(['home', 'office']).default('home'),
  isDefault: z.boolean().optional().default(false),
});

export const updateAddressSchema = createAddressSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Provide at least one field to update' }
);

export const addToCartSchema = z.object({
  productId: z.string().trim().min(24).max(24),
  size: z.string().trim().min(1).max(20),
  color: z.string().trim().min(1).max(40),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export const updateCartQtySchema = z.object({
  quantity: z.coerce.number().int().min(1).max(10),
});

export const applyCouponSchema = z.object({
  couponCode: z.string().trim().max(30).nullable(),
});

export const moveWishlistToCartSchema = z.object({
  size: z.string().trim().min(1).max(20),
  color: z.string().trim().min(1).max(40),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export const pincodeCheckQuerySchema = z.object({
  pincode: indianPincodeSchema,
});

export const submitReviewSchema = z.object({
  productId: z.string().trim().length(24),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(100).optional(),
  comment: z
    .string()
    .trim()
    .min(5, 'Review comment must be at least 5 characters')
    .max(600),
});

export const deleteAccountSchema = z.object({
  confirmText: z.literal('DELETE', {
    errorMap: () => ({ message: 'Type DELETE exactly to confirm account deletion' }),
  }),
  currentPassword: z.string().min(1).max(72).optional(),
});

export const createSupportTicketSchema = z.object({
  orderNumber: z.string().trim().max(40).optional(),
  category: z.enum([
    'Order Issue',
    'Payment / Refund',
    'Return / Exchange',
    'Size & Product',
    'Account & Security',
  ]),
  subject: z.string().trim().min(4, 'Subject must be at least 4 characters').max(120),
  message: z.string().trim().min(10, 'Please describe your issue in 10+ characters').max(1000),
});

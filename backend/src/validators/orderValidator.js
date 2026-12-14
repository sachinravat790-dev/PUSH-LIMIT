import { z } from 'zod';

const indianMobileSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

const indianPincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian pincode');

const inlineAddressSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: indianMobileSchema,
  houseStreet: z.string().trim().min(5).max(250),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: indianPincodeSchema,
  type: z.enum(['home', 'office']).default('home'),
});

const orderItemInputSchema = z.object({
  productId: z.string().trim().length(24),
  size: z.string().trim().min(1).max(20),
  color: z.string().trim().min(1).max(40),
  quantity: z.coerce.number().int().min(1).max(10),
});

export const createOrderSchema = z
  .object({
    addressId: z.string().trim().length(24).optional(),
    shippingAddress: inlineAddressSchema.optional(),
    items: z.array(orderItemInputSchema).min(1).max(20).optional(),
    couponCode: z.string().trim().max(30).nullable().optional(),
    paymentMethod: z.enum(['UPI', 'CARD', 'NET_BANKING', 'COD']),
    guestName: z.string().trim().min(2).max(80).optional(),
  })
  .refine((data) => Boolean(data.addressId) || Boolean(data.shippingAddress), {
    message: 'Select a saved address or provide a shipping address',
  });

export const verifyPaymentSchema = z.object({
  gatewayOrderId: z.string().trim().min(4).max(120),
  gatewayPaymentId: z.string().trim().min(4).max(120),
  signature: z.string().trim().min(16).max(256),
});

export const createReturnSchema = z
  .object({
    orderId: z.string().trim().length(24),
    orderItemId: z.string().trim().length(24),
    type: z.enum(['return', 'exchange']),
    reason: z.enum([
      'Size issue',
      'Damaged product',
      'Wrong item delivered',
      'Quality not as expected',
      'Defective',
      'Other',
    ]),
    comment: z.string().trim().max(500).optional(),
    exchangeSize: z.string().trim().min(1).max(20).optional(),
    exchangeColor: z.string().trim().min(1).max(40).optional(),
  })
  .refine(
    (data) =>
      data.type !== 'exchange' || Boolean(data.exchangeSize || data.exchangeColor),
    {
      message: 'Please specify preferred size or color for exchange',
    }
  );

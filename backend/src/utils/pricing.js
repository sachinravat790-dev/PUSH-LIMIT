import { AppError } from '../middlewares/errorHandler.js';

const COUPON_RULES = {
  PUSHLIMIT10: {
    minSubtotalInr: 999,
    computeDiscount: (subtotal) => Math.min(Math.round(subtotal * 0.1), 500),
    description: '10% off (up to Rs. 500) on orders Rs. 999+',
  },
  FIRST150: {
    minSubtotalInr: 1299,
    computeDiscount: () => 150,
    description: 'Flat Rs. 150 off on orders Rs. 1299+',
  },
};

export const FREE_SHIPPING_THRESHOLD_INR = 999;
export const STANDARD_SHIPPING_INR = 79;

export function getAvailableCoupons() {
  return Object.entries(COUPON_RULES).map(([code, rule]) => ({
    code,
    minSubtotalInr: rule.minSubtotalInr,
    description: rule.description,
  }));
}

/**
 * Authoritative server-side cart/order pricing calculator.
 * Never trusts prices or totals sent from the client.
 */
export function calculateServerPricing(lineItems, couponCode = null) {
  const subtotalInr = lineItems.reduce((sum, item) => sum + item.lineTotalInr, 0);

  if (lineItems.length === 0) {
    return {
      subtotalInr: 0,
      discountInr: 0,
      shippingInr: 0,
      totalInr: 0,
      appliedCouponCode: null,
      couponNote: null,
    };
  }

  let discountInr = 0;
  let validCouponCode = null;
  let couponNote = null;

  if (couponCode) {
    const rule = COUPON_RULES[couponCode.toUpperCase()];
    if (rule && subtotalInr >= rule.minSubtotalInr) {
      validCouponCode = couponCode.toUpperCase();
      discountInr = rule.computeDiscount(subtotalInr);
      couponNote = rule.description;
    } else if (rule) {
      couponNote = `Add Rs. ${rule.minSubtotalInr - subtotalInr} more to unlock ${couponCode.toUpperCase()}`;
    }
  }

  const shippingInr = subtotalInr >= FREE_SHIPPING_THRESHOLD_INR ? 0 : STANDARD_SHIPPING_INR;
  const totalInr = Math.max(subtotalInr - discountInr + shippingInr, 1);

  return {
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr,
    appliedCouponCode: validCouponCode,
    couponNote,
  };
}

export function validateCouponForSubtotal(couponCode, subtotalInr) {
  const normalized = couponCode.trim().toUpperCase();
  const rule = COUPON_RULES[normalized];
  if (!rule) {
    throw new AppError(400, 'Invalid coupon code', 'INVALID_COUPON');
  }
  if (subtotalInr < rule.minSubtotalInr) {
    throw new AppError(
      400,
      `Coupon ${normalized} requires minimum order of Rs. ${rule.minSubtotalInr}`,
      'COUPON_MIN_SUBTOTAL'
    );
  }
  return normalized;
}

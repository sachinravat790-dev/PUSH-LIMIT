import { Router } from 'express';
import { handlePaymentWebhook, handlePlaceOrder } from '../controllers/orderController.js';
import { requireBuyerOrGuestOtp } from '../middlewares/auth.js';
import { checkoutLimiter } from '../middlewares/security.js';
import { validateBody } from '../middlewares/validate.js';
import { createOrderSchema } from '../validators/orderValidator.js';

const router = Router();

// Checkout supports authenticated mobile-verified buyers OR verified Guest OTP checkout
router.post(
  '/checkout',
  checkoutLimiter,
  requireBuyerOrGuestOtp,
  validateBody(createOrderSchema),
  handlePlaceOrder
);

// Payment gateway webhook (authenticated via HMAC X-Razorpay-Signature)
router.post('/webhook/payment', handlePaymentWebhook);

export default router;

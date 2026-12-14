import { Router } from 'express';
import {
  handleCreateAddress,
  handleDeleteAddress,
  handleListAddresses,
  handleSetDefaultAddress,
  handleUpdateAddress,
} from '../controllers/addressController.js';
import {
  handleAddCartItem,
  handleApplyCoupon,
  handleGetCart,
  handleRemoveCartItem,
  handleUpdateCartItem,
} from '../controllers/cartController.js';
import {
  handleCancelOrder,
  handleDevCompletePayment,
  handleGetOrder,
  handleGetOrderInvoice,
  handleGetOrderTracking,
  handleListOrders,
  handlePlaceOrder,
  handleVerifyPayment,
} from '../controllers/orderController.js';
import {
  handleListNotifications,
  handleMarkAllNotificationsRead,
  handleMarkNotificationRead,
} from '../controllers/notificationController.js';
import { handleGetRewards } from '../controllers/rewardController.js';
import {
  handleDeleteReview,
  handleGetBuyerReviews,
  handleSubmitReview,
} from '../controllers/reviewController.js';
import {
  handleChangePassword,
  handleDeleteAccount,
  handleGetProfile,
  handleUpdateProfile,
  handleUploadAvatar,
} from '../controllers/profileController.js';
import {
  handleCreateSupportTicket,
  handleListSupportTickets,
} from '../controllers/supportController.js';
import {
  handleCreateReturn,
  handleGetReturn,
  handleListReturns,
} from '../controllers/returnController.js';
import {
  handleAddToWishlist,
  handleGetWishlist,
  handleMoveToCart,
  handleRemoveFromWishlist,
} from '../controllers/wishlistController.js';
import { requireAuth, requireVerifiedMobile } from '../middlewares/auth.js';
import { checkoutLimiter, noSqlSanitizer } from '../middlewares/security.js';
import { validateBody } from '../middlewares/validate.js';
import { imageUploadMiddleware } from '../utils/uploadSecurity.js';
import {
  addToCartSchema,
  applyCouponSchema,
  changePasswordSchema,
  createAddressSchema,
  createSupportTicketSchema,
  deleteAccountSchema,
  moveWishlistToCartSchema,
  submitReviewSchema,
  updateAddressSchema,
  updateCartQtySchema,
  updateProfileSchema,
} from '../validators/buyerValidator.js';
import {
  createOrderSchema,
  createReturnSchema,
  verifyPaymentSchema,
} from '../validators/orderValidator.js';

const router = Router();

// Every buyer route requires valid authenticated JWT + active tokenVersion
router.use(requireAuth);

// Profile
router.get('/profile', handleGetProfile);
router.patch('/profile', validateBody(updateProfileSchema), handleUpdateProfile);
router.post(
  '/profile/change-password',
  validateBody(changePasswordSchema),
  handleChangePassword
);
router.post(
  '/profile/avatar',
  imageUploadMiddleware.single('avatar'),
  handleUploadAvatar
);

// Addresses (strictly isolated by req.user._id)
router.get('/addresses', handleListAddresses);
router.post('/addresses', validateBody(createAddressSchema), handleCreateAddress);
router.patch('/addresses/:addressId', validateBody(updateAddressSchema), handleUpdateAddress);
router.patch('/addresses/:addressId/default', handleSetDefaultAddress);
router.delete('/addresses/:addressId', handleDeleteAddress);

// Cart & Coupons
router.get('/cart', handleGetCart);
router.post('/cart/items', validateBody(addToCartSchema), handleAddCartItem);
router.patch(
  '/cart/items/:itemId',
  validateBody(updateCartQtySchema),
  handleUpdateCartItem
);
router.delete('/cart/items/:itemId', handleRemoveCartItem);
router.post('/cart/coupon', validateBody(applyCouponSchema), handleApplyCoupon);

// Wishlist & Move to Cart
router.get('/wishlist', handleGetWishlist);
router.post('/wishlist/:productId', handleAddToWishlist);
router.delete('/wishlist/:productId', handleRemoveFromWishlist);
router.post(
  '/wishlist/:productId/move-to-cart',
  validateBody(moveWishlistToCartSchema),
  handleMoveToCart
);

// Orders, Checkout, Tracking & Invoice (strictly scoped to req.user._id)
router.get('/orders', handleListOrders);
router.post(
  '/orders',
  checkoutLimiter,
  requireVerifiedMobile,
  validateBody(createOrderSchema),
  handlePlaceOrder
);
router.get('/orders/:orderId', handleGetOrder);
router.get('/orders/:orderId/tracking', handleGetOrderTracking);
router.get('/orders/:orderId/invoice', handleGetOrderInvoice);
router.post(
  '/orders/:orderId/verify-payment',
  validateBody(verifyPaymentSchema),
  handleVerifyPayment
);
router.post('/orders/:orderId/dev-complete-payment', handleDevCompletePayment);
router.post('/orders/:orderId/cancel', handleCancelOrder);

// Buyer Notifications, Rewards & Reviews
router.get('/notifications', handleListNotifications);
router.patch('/notifications/read-all', handleMarkAllNotificationsRead);
router.patch('/notifications/:notificationId/read', handleMarkNotificationRead);

router.get('/rewards', handleGetRewards);

router.get('/reviews', handleGetBuyerReviews);
router.post('/reviews', validateBody(submitReviewSchema), handleSubmitReview);
router.delete('/reviews/:reviewId', handleDeleteReview);

// Help / Support & Account Deletion
router.get('/support', handleListSupportTickets);
router.post('/support', validateBody(createSupportTicketSchema), handleCreateSupportTicket);
router.delete('/account', validateBody(deleteAccountSchema), handleDeleteAccount);

// 7-Day Returns / Exchange (magic-byte photo validation + delivered window check)
router.get('/returns', handleListReturns);
router.post(
  '/returns',
  imageUploadMiddleware.array('photos', 4),
  noSqlSanitizer,
  validateBody(createReturnSchema),
  handleCreateReturn
);
router.get('/returns/:returnId', handleGetReturn);

export default router;

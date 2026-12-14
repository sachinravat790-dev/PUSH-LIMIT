import { AppError } from '../middlewares/errorHandler.js';
import { Order, Product, Review, User } from '../models/index.js';
import { assertObjectId } from '../utils/objectId.js';

export async function listProductReviews(productId) {
  assertObjectId(productId, 'product ID');

  const reviews = await Review.find({ productId })
    .select('reviewerName rating title comment isVerifiedPurchase createdAt')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const totalCount = reviews.length;
  const averageRating =
    totalCount > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1))
      : 0;

  return {
    averageRating,
    totalCount,
    reviews,
  };
}

export async function listBuyerReviewsAndEligible(userId) {
  const [reviews, orders] = await Promise.all([
    Review.find({ userId })
      .populate('productId', 'title images slug priceInr')
      .sort({ createdAt: -1 })
      .lean(),
    Order.find({ userId, orderStatus: { $ne: 'Cancelled' } })
      .select('items orderNumber createdAt')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const reviewedProductIds = new Set(reviews.map((r) => String(r.productId?._id || r.productId)));
  const eligibleMap = new Map();

  for (const ord of orders) {
    for (const item of ord.items) {
      const pid = String(item.productId);
      if (!reviewedProductIds.has(pid) && !eligibleMap.has(pid)) {
        eligibleMap.set(pid, {
          productId: pid,
          orderId: String(ord._id),
          orderNumber: ord.orderNumber,
          title: item.title,
          image: item.image,
        });
      }
    }
  }

  return {
    reviews,
    eligibleProducts: Array.from(eligibleMap.values()),
  };
}

/**
 * Allows verified purchasers to submit or update a review for a purchased product.
 */
export async function submitVerifiedReview(userId, payload) {
  assertObjectId(payload.productId, 'product ID');

  const [product, user, matchingOrder] = await Promise.all([
    Product.findOne({ _id: payload.productId, isActive: true }).select('_id'),
    User.findOne({ _id: userId, isDeleted: false }).select('name'),
    Order.findOne({
      userId,
      orderStatus: { $ne: 'Cancelled' },
      'items.productId': payload.productId,
    }).select('_id'),
  ]);

  if (!product) {
    throw new AppError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }
  if (!user) {
    throw new AppError(404, 'Buyer not found', 'USER_NOT_FOUND');
  }
  if (!matchingOrder) {
    throw new AppError(
      403,
      'Only buyers who purchased this product can write a verified review',
      'VERIFIED_PURCHASE_REQUIRED'
    );
  }

  const review = await Review.findOneAndUpdate(
    { userId, productId: product._id },
    {
      $set: {
        orderId: matchingOrder._id,
        reviewerName: user.name,
        rating: payload.rating,
        title: payload.title?.trim() || '',
        comment: payload.comment.trim(),
        isVerifiedPurchase: true,
      },
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  return review;
}

export async function deleteBuyerReview(userId, reviewId) {
  assertObjectId(reviewId, 'review ID');
  const deleted = await Review.findOneAndDelete({ _id: reviewId, userId });
  if (!deleted) {
    throw new AppError(404, 'Review not found', 'REVIEW_NOT_FOUND');
  }
  return { deletedId: String(deleted._id) };
}

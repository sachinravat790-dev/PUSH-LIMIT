import {
  deleteBuyerReview,
  listBuyerReviewsAndEligible,
  listProductReviews,
  submitVerifiedReview,
} from '../services/reviewService.js';

export async function handleGetProductReviews(req, res, next) {
  try {
    const data = await listProductReviews(req.params.productId);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetBuyerReviews(req, res, next) {
  try {
    const data = await listBuyerReviewsAndEligible(req.user._id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

export async function handleSubmitReview(req, res, next) {
  try {
    const review = await submitVerifiedReview(req.user._id, req.body);
    return res.status(201).json({
      success: true,
      message: 'Review published successfully',
      data: { review },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleDeleteReview(req, res, next) {
  try {
    const data = await deleteBuyerReview(req.user._id, req.params.reviewId);
    return res.status(200).json({
      success: true,
      message: 'Review deleted',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

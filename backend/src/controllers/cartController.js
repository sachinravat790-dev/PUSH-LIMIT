import {
  addItemToCart,
  applyCartCoupon,
  getUserCart,
  removeCartItem,
  updateCartItemQty,
} from '../services/cartService.js';

export async function handleGetCart(req, res, next) {
  try {
    const cart = await getUserCart(req.user._id);
    return res.status(200).json({ success: true, data: { cart } });
  } catch (err) {
    return next(err);
  }
}

export async function handleAddCartItem(req, res, next) {
  try {
    const cart = await addItemToCart(req.user._id, req.body);
    return res.status(201).json({
      success: true,
      message: 'Added to cart',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleUpdateCartItem(req, res, next) {
  try {
    const cart = await updateCartItemQty(req.user._id, req.params.itemId, req.body.quantity);
    return res.status(200).json({
      success: true,
      message: 'Cart updated',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleRemoveCartItem(req, res, next) {
  try {
    const cart = await removeCartItem(req.user._id, req.params.itemId);
    return res.status(200).json({
      success: true,
      message: 'Removed from cart',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleApplyCoupon(req, res, next) {
  try {
    const cart = await applyCartCoupon(req.user._id, req.body.couponCode);
    return res.status(200).json({
      success: true,
      message: req.body.couponCode ? 'Coupon applied' : 'Coupon removed',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
}

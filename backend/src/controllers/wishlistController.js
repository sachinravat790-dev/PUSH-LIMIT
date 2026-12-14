import {
  addToWishlist,
  getUserWishlist,
  moveWishlistItemToCart,
  removeFromWishlist,
} from '../services/wishlistService.js';

export async function handleGetWishlist(req, res, next) {
  try {
    const items = await getUserWishlist(req.user._id);
    return res.status(200).json({ success: true, data: { wishlist: items } });
  } catch (err) {
    return next(err);
  }
}

export async function handleAddToWishlist(req, res, next) {
  try {
    const items = await addToWishlist(req.user._id, req.params.productId);
    return res.status(200).json({
      success: true,
      message: 'Added to wishlist',
      data: { wishlist: items },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleRemoveFromWishlist(req, res, next) {
  try {
    const items = await removeFromWishlist(req.user._id, req.params.productId);
    return res.status(200).json({
      success: true,
      message: 'Removed from wishlist',
      data: { wishlist: items },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleMoveToCart(req, res, next) {
  try {
    const result = await moveWishlistItemToCart(req.user._id, req.params.productId, req.body);
    return res.status(200).json({
      success: true,
      message: 'Moved from wishlist to cart',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

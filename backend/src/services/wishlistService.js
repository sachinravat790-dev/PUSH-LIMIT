import { AppError } from '../middlewares/errorHandler.js';
import { Product, Wishlist } from '../models/index.js';
import { assertObjectId } from '../utils/objectId.js';
import { addItemToCart } from './cartService.js';

async function formatWishlist(wishlist) {
  if (!wishlist || wishlist.items.length === 0) {
    return [];
  }

  const productIds = wishlist.items.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: productIds }, isActive: true }).lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  return wishlist.items
    .map((entry) => {
      const product = productMap.get(String(entry.productId));
      if (!product) return null;
      return {
        addedAt: entry.addedAt,
        product,
      };
    })
    .filter(Boolean);
}

export async function getUserWishlist(userId) {
  const wishlist = await Wishlist.findOne({ userId });
  return formatWishlist(wishlist);
}

export async function addToWishlist(userId, productId) {
  assertObjectId(productId, 'product ID');

  const product = await Product.findOne({ _id: productId, isActive: true }).select('_id');
  if (!product) {
    throw new AppError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  let wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) {
    wishlist = new Wishlist({ userId, items: [] });
  }

  const alreadyExists = wishlist.items.some((i) => String(i.productId) === String(productId));
  if (!alreadyExists) {
    wishlist.items.unshift({ productId: product._id, addedAt: new Date() });
    await wishlist.save();
  }

  return formatWishlist(wishlist);
}

export async function removeFromWishlist(userId, productId) {
  assertObjectId(productId, 'product ID');

  const wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) {
    return [];
  }

  wishlist.items = wishlist.items.filter((i) => String(i.productId) !== String(productId));
  await wishlist.save();
  return formatWishlist(wishlist);
}

/**
 * Atomically adds wishlisted product variant to Cart and removes it from Wishlist.
 */
export async function moveWishlistItemToCart(userId, productId, { size, color, quantity }) {
  assertObjectId(productId, 'product ID');

  const cart = await addItemToCart(userId, { productId, size, color, quantity });
  const wishlist = await removeFromWishlist(userId, productId);

  return { cart, wishlist };
}

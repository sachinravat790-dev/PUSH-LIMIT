import { AppError } from '../middlewares/errorHandler.js';
import { Cart, Product } from '../models/index.js';
import { assertObjectId } from '../utils/objectId.js';
import { calculateServerPricing, validateCouponForSubtotal } from '../utils/pricing.js';

function findVariant(product, size, color) {
  return product.variants.find(
    (v) =>
      v.size.toLowerCase() === size.trim().toLowerCase() &&
      v.color.toLowerCase() === color.trim().toLowerCase()
  );
}

async function formatPopulatedCart(cart) {
  if (!cart || cart.items.length === 0) {
    return {
      items: [],
      ...calculateServerPricing([], null),
    };
  }

  const productIds = cart.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds }, isActive: true }).lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const lineItems = [];
  for (const item of cart.items) {
    const product = productMap.get(String(item.productId));
    if (!product) continue;

    const variant = findVariant(product, item.size, item.color);
    const availableStock = variant ? variant.stock : 0;
    const lineTotalInr = product.priceInr * item.quantity;

    lineItems.push({
      itemId: String(item._id),
      productId: String(product._id),
      title: product.title,
      slug: product.slug,
      image: product.images?.[0] || '',
      size: variant ? variant.size : item.size,
      color: variant ? variant.color : item.color,
      unitPriceInr: product.priceInr,
      mrpInr: product.mrpInr,
      quantity: item.quantity,
      availableStock,
      inStock: availableStock >= item.quantity,
      lineTotalInr,
    });
  }

  const pricing = calculateServerPricing(lineItems, cart.appliedCouponCode);
  return {
    items: lineItems,
    ...pricing,
  };
}

export async function getUserCart(userId) {
  const cart = await Cart.findOne({ userId });
  return formatPopulatedCart(cart);
}

export async function addItemToCart(userId, { productId, size, color, quantity }) {
  assertObjectId(productId, 'product ID');

  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) {
    throw new AppError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  const variant = findVariant(product, size, color);
  if (!variant) {
    throw new AppError(400, 'Selected size/color variant is unavailable', 'VARIANT_UNAVAILABLE');
  }

  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = new Cart({ userId, items: [] });
  }

  const existingItem = cart.items.find(
    (item) =>
      String(item.productId) === String(product._id) &&
      item.size.toLowerCase() === variant.size.toLowerCase() &&
      item.color.toLowerCase() === variant.color.toLowerCase()
  );

  const nextQty = (existingItem ? existingItem.quantity : 0) + quantity;
  if (nextQty > 10) {
    throw new AppError(400, 'Maximum 10 units per item allowed in cart', 'MAX_CART_QTY');
  }
  if (nextQty > variant.stock) {
    throw new AppError(
      400,
      `Only ${variant.stock} unit(s) available for ${variant.size} / ${variant.color}`,
      'OUT_OF_STOCK'
    );
  }

  if (existingItem) {
    existingItem.quantity = nextQty;
  } else {
    cart.items.push({
      productId: product._id,
      size: variant.size,
      color: variant.color,
      quantity,
    });
  }

  await cart.save();
  return formatPopulatedCart(cart);
}

export async function updateCartItemQty(userId, itemId, quantity) {
  assertObjectId(itemId, 'cart item ID');

  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new AppError(404, 'Cart not found', 'CART_NOT_FOUND');
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new AppError(404, 'Cart item not found', 'CART_ITEM_NOT_FOUND');
  }

  const product = await Product.findOne({ _id: item.productId, isActive: true }).lean();
  if (!product) {
    throw new AppError(404, 'Product is no longer available', 'PRODUCT_NOT_FOUND');
  }

  const variant = findVariant(product, item.size, item.color);
  if (!variant || variant.stock < quantity) {
    throw new AppError(
      400,
      `Only ${variant?.stock || 0} unit(s) available in stock`,
      'OUT_OF_STOCK'
    );
  }

  item.quantity = quantity;
  await cart.save();
  return formatPopulatedCart(cart);
}

export async function removeCartItem(userId, itemId) {
  assertObjectId(itemId, 'cart item ID');

  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new AppError(404, 'Cart not found', 'CART_NOT_FOUND');
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new AppError(404, 'Cart item not found', 'CART_ITEM_NOT_FOUND');
  }

  item.deleteOne();
  if (cart.items.length === 0) {
    cart.appliedCouponCode = null;
  }
  await cart.save();
  return formatPopulatedCart(cart);
}

export async function applyCartCoupon(userId, couponCode) {
  const cart = await Cart.findOne({ userId });
  if (!cart || cart.items.length === 0) {
    throw new AppError(400, 'Add items to cart before applying a coupon', 'EMPTY_CART');
  }

  if (!couponCode) {
    cart.appliedCouponCode = null;
    await cart.save();
    return formatPopulatedCart(cart);
  }

  const current = await formatPopulatedCart(cart);
  const validCode = validateCouponForSubtotal(couponCode, current.subtotalInr);
  cart.appliedCouponCode = validCode;
  await cart.save();
  return formatPopulatedCart(cart);
}

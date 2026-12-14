import { AppError } from '../middlewares/errorHandler.js';
import { Product } from '../models/index.js';
import { assertObjectId } from '../utils/objectId.js';

export async function listActiveProducts({ category } = {}) {
  const filter = { isActive: true };
  if (category && typeof category === 'string') {
    filter.category = category.trim();
  }
  return Product.find(filter).sort({ createdAt: -1 }).lean();
}

export async function getProductById(productId) {
  assertObjectId(productId, 'product ID');
  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) {
    throw new AppError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }
  return product;
}

/**
 * Checks delivery and Cash-on-Delivery serviceability for a 6-digit Indian pincode.
 */
export async function checkProductPincodeServiceability(productId, pincode) {
  const product = await getProductById(productId);

  if (product.unserviceablePincodes?.includes(pincode)) {
    return {
      pincode,
      serviceable: false,
      codAvailable: false,
      estimatedDays: null,
      message: `Delivery not available at pincode ${pincode}`,
    };
  }

  const codAvailable =
    Boolean(product.codAllowed) && !(product.blockedCodPincodes || []).includes(pincode);

  // Metro pincodes (110xxx, 400xxx, 560xxx, 500xxx, 600xxx, 700xxx) get faster estimate
  const isMetro = /^(110|400|560|500|600|700)/.test(pincode);

  return {
    pincode,
    serviceable: true,
    codAvailable,
    estimatedDays: isMetro ? '2-3 business days' : '4-6 business days',
    message: codAvailable
      ? 'Express delivery & Cash on Delivery available'
      : 'Prepaid delivery available (COD unavailable for this pincode)',
  };
}

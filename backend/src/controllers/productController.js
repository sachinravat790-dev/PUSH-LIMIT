import { AppError } from '../middlewares/errorHandler.js';
import {
  checkProductPincodeServiceability,
  getProductById,
  listActiveProducts,
} from '../services/productService.js';
import { pincodeCheckQuerySchema } from '../validators/buyerValidator.js';

export async function handleListProducts(req, res, next) {
  try {
    const products = await listActiveProducts({ category: req.query.category });
    return res.status(200).json({ success: true, data: { products } });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetProduct(req, res, next) {
  try {
    const product = await getProductById(req.params.productId);
    return res.status(200).json({ success: true, data: { product } });
  } catch (err) {
    return next(err);
  }
}

export async function handleCheckPincode(req, res, next) {
  try {
    const parsed = pincodeCheckQuerySchema.safeParse({ pincode: req.query.pincode });
    if (!parsed.success) {
      throw new AppError(400, parsed.error.issues[0]?.message || 'Invalid pincode', 'INVALID_PINCODE');
    }
    const result = await checkProductPincodeServiceability(
      req.params.productId,
      parsed.data.pincode
    );
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

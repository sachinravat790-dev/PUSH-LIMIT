import { Router } from 'express';
import {
  handleCheckPincode,
  handleGetProduct,
  handleListProducts,
} from '../controllers/productController.js';
import { handleGetProductReviews } from '../controllers/reviewController.js';

const router = Router();

router.get('/', handleListProducts);
router.get('/:productId', handleGetProduct);
router.get('/:productId/check-pincode', handleCheckPincode);
router.get('/:productId/reviews', handleGetProductReviews);

export default router;

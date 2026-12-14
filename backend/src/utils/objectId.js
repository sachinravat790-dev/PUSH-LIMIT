import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';

export function assertObjectId(id, label = 'Resource ID') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label}`, 'INVALID_OBJECT_ID');
  }
  return id;
}

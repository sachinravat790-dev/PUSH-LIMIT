import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Order, ReturnRequest } from '../models/index.js';
import { assertObjectId } from '../utils/objectId.js';
import { removeSafeLocalUpload, saveSafeImage } from '../utils/uploadSecurity.js';

export async function createReturnRequest(userId, payload, files) {
  assertObjectId(payload.orderId, 'order ID');
  assertObjectId(payload.orderItemId, 'order item ID');

  if (!Array.isArray(files) || files.length < 1 || files.length > 4) {
    throw new AppError(
      400,
      'Please upload between 1 and 4 product photos for return/exchange',
      'RETURN_PHOTOS_REQUIRED'
    );
  }

  const order = await Order.findOne({ _id: payload.orderId, userId });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  if (order.orderStatus !== 'Delivered' || !order.deliveredAt) {
    throw new AppError(
      400,
      'Return/Exchange can only be requested after the order is delivered',
      'ORDER_NOT_DELIVERED'
    );
  }

  if (!order.isReturnEligible(env.RETURN_WINDOW_DAYS)) {
    throw new AppError(
      400,
      `The ${env.RETURN_WINDOW_DAYS}-day return window has expired for this order`,
      'RETURN_WINDOW_CLOSED'
    );
  }

  const orderItem = order.items.id(payload.orderItemId);
  if (!orderItem) {
    throw new AppError(404, 'Item not found in this order', 'ORDER_ITEM_NOT_FOUND');
  }

  const existingRequest = await ReturnRequest.findOne({
    userId,
    orderId: order._id,
    orderItemId: orderItem._id,
  }).select('_id');
  if (existingRequest) {
    throw new AppError(
      409,
      'A return/exchange request already exists for this item',
      'RETURN_ALREADY_EXISTS'
    );
  }

  const savedPhotoUrls = [];
  try {
    for (const file of files) {
      const url = await saveSafeImage(file.buffer, 'returns');
      savedPhotoUrls.push(url);
    }

    const request = await ReturnRequest.create({
      userId,
      orderId: order._id,
      orderItemId: orderItem._id,
      type: payload.type,
      reason: payload.reason,
      comment: payload.comment,
      photos: savedPhotoUrls,
      ...(payload.type === 'exchange'
        ? {
            exchangePreference: {
              size: payload.exchangeSize || orderItem.size,
              color: payload.exchangeColor || orderItem.color,
            },
          }
        : {}),
      status: 'Requested',
      statusHistory: [
        {
          status: 'Requested',
          note: `${payload.type === 'exchange' ? 'Exchange' : 'Return'} request submitted by buyer`,
        },
      ],
    });

    return request.toObject();
  } catch (err) {
    for (const url of savedPhotoUrls) {
      await removeSafeLocalUpload(url);
    }
    throw err;
  }
}

export async function listBuyerReturns(userId) {
  return ReturnRequest.find({ userId })
    .populate('orderId', 'orderNumber orderStatus deliveredAt totalInr')
    .sort({ createdAt: -1 })
    .lean();
}

export async function getBuyerReturnById(userId, returnId) {
  assertObjectId(returnId, 'return request ID');

  const request = await ReturnRequest.findOne({ _id: returnId, userId })
    .populate('orderId', 'orderNumber orderStatus deliveredAt totalInr items')
    .lean();
  if (!request) {
    throw new AppError(404, 'Return request not found', 'RETURN_NOT_FOUND');
  }
  return request;
}

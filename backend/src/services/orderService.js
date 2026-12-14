import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { Address, Cart, Order, Product, User } from '../models/index.js';
import { assertObjectId } from '../utils/objectId.js';
import { calculateServerPricing, validateCouponForSubtotal } from '../utils/pricing.js';
import { dispatchBuyerNotification } from './notificationService.js';
import {
  createGatewayOrder,
  signGatewayPayload,
  verifyGatewaySignature,
  verifyWebhookSignature,
} from './paymentService.js';

const TRACKING_STAGES = ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'];
const MS_IN_DAY = 24 * 60 * 60 * 1000;

export function signGatewayPayment(gatewayOrderId, gatewayPaymentId) {
  return signGatewayPayload(gatewayOrderId, gatewayPaymentId);
}

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PL-${datePart}-${randPart}`;
}

function findVariant(product, size, color) {
  return product.variants.find(
    (v) =>
      v.size.toLowerCase() === size.trim().toLowerCase() &&
      v.color.toLowerCase() === color.trim().toLowerCase()
  );
}

async function resolveBuyerUser(authContext, payload) {
  if (authContext.user) {
    if (!authContext.user.isMobileVerified) {
      throw new AppError(403, 'Mobile OTP verification required before placing order', 'MOBILE_NOT_VERIFIED');
    }
    return authContext.user;
  }

  const mobile = authContext.guestCheckout?.mobile;
  if (!mobile) {
    throw new AppError(401, 'Verified login or guest OTP required', 'VERIFICATION_REQUIRED');
  }

  let user = await User.findOne({ mobile, isDeleted: false });
  if (!user) {
    const guestName = (
      payload.guestName ||
      payload.shippingAddress?.name ||
      'Push Limit Guest'
    ).slice(0, 80);
    user = await User.create({
      name: guestName,
      mobile,
      authProvider: 'mobile_otp',
      isMobileVerified: true,
    });
  } else if (!user.isMobileVerified) {
    user.isMobileVerified = true;
    await user.save();
  }

  return user;
}

async function resolveShippingAddress(userId, payload) {
  if (payload.addressId) {
    assertObjectId(payload.addressId, 'address ID');
    const saved = await Address.findOne({ _id: payload.addressId, userId }).lean();
    if (!saved) {
      throw new AppError(404, 'Selected address not found', 'ADDRESS_NOT_FOUND');
    }
    return {
      name: saved.name,
      phone: saved.phone,
      houseStreet: saved.houseStreet,
      city: saved.city,
      state: saved.state,
      pincode: saved.pincode,
      type: saved.type,
    };
  }

  return payload.shippingAddress;
}

async function resolveRawOrderItems(userId, isAuthenticatedUser, payload) {
  if (payload.items && payload.items.length > 0) {
    return {
      rawItems: payload.items,
      couponCode: payload.couponCode || null,
      usedCart: false,
    };
  }

  if (!isAuthenticatedUser) {
    throw new AppError(400, 'Order items are required for guest checkout', 'ITEMS_REQUIRED');
  }

  const cart = await Cart.findOne({ userId }).lean();
  if (!cart || cart.items.length === 0) {
    throw new AppError(400, 'Your cart is empty', 'EMPTY_CART');
  }

  return {
    rawItems: cart.items,
    couponCode:
      payload.couponCode !== undefined ? payload.couponCode : cart.appliedCouponCode || null,
    usedCart: true,
  };
}

async function buildOrderItemsAndVerifyPincode(rawItems, shippingAddress, paymentMethod) {
  const productIds = rawItems.map((i) => {
    assertObjectId(String(i.productId), 'product ID');
    return i.productId;
  });

  const products = await Product.find({ _id: { $in: productIds }, isActive: true }).lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const orderItems = [];
  for (const raw of rawItems) {
    const product = productMap.get(String(raw.productId));
    if (!product) {
      throw new AppError(404, 'One or more products are no longer available', 'PRODUCT_NOT_FOUND');
    }

    if (product.unserviceablePincodes?.includes(shippingAddress.pincode)) {
      throw new AppError(
        400,
        `${product.title} is not deliverable to pincode ${shippingAddress.pincode}`,
        'PINCODE_UNSERVICEABLE'
      );
    }

    if (
      paymentMethod === 'COD' &&
      (!product.codAllowed || product.blockedCodPincodes?.includes(shippingAddress.pincode))
    ) {
      throw new AppError(
        400,
        `Cash on Delivery is unavailable for ${product.title} at pincode ${shippingAddress.pincode}`,
        'COD_UNAVAILABLE'
      );
    }

    const variant = findVariant(product, raw.size, raw.color);
    if (!variant) {
      throw new AppError(
        400,
        `Variant ${raw.size}/${raw.color} unavailable for ${product.title}`,
        'VARIANT_UNAVAILABLE'
      );
    }

    if (variant.stock < raw.quantity) {
      throw new AppError(
        400,
        `Only ${variant.stock} unit(s) left for ${product.title} (${variant.size}/${variant.color})`,
        'OUT_OF_STOCK'
      );
    }

    orderItems.push({
      productId: product._id,
      title: product.title,
      size: variant.size,
      color: variant.color,
      image: product.images?.[0] || '',
      unitPriceInr: product.priceInr,
      quantity: raw.quantity,
      lineTotalInr: product.priceInr * raw.quantity,
    });
  }

  return orderItems;
}

async function assertCodFraudGuards(userId, totalInr) {
  if (totalInr > env.COD_MAX_AMOUNT_INR) {
    throw new AppError(
      400,
      `Cash on Delivery is capped at Rs. ${env.COD_MAX_AMOUNT_INR}. Choose UPI/Card/Net Banking.`,
      'COD_LIMIT_EXCEEDED'
    );
  }

  const dayAgo = new Date(Date.now() - MS_IN_DAY);
  const recentCodCount = await Order.countDocuments({
    userId,
    paymentMethod: 'COD',
    orderStatus: { $ne: 'Cancelled' },
    createdAt: { $gte: dayAgo },
  });

  if (recentCodCount >= env.MAX_DAILY_COD_ORDERS) {
    throw new AppError(
      429,
      `Daily COD order limit (${env.MAX_DAILY_COD_ORDERS}) reached. Please pay online.`,
      'COD_DAILY_LIMIT'
    );
  }
}

async function reserveStockAtomically(orderItems) {
  const reserved = [];
  for (const item of orderItems) {
    const updated = await Product.findOneAndUpdate(
      {
        _id: item.productId,
        isActive: true,
        variants: {
          $elemMatch: {
            size: item.size,
            color: item.color,
            stock: { $gte: item.quantity },
          },
        },
      },
      { $inc: { 'variants.$.stock': -item.quantity } },
      { new: true }
    );

    if (!updated) {
      await restoreStock(reserved);
      throw new AppError(
        409,
        `Insufficient stock for ${item.title} (${item.size}/${item.color})`,
        'OUT_OF_STOCK'
      );
    }
    reserved.push(item);
  }
}

async function restoreStock(items) {
  for (const item of items) {
    await Product.updateOne(
      {
        _id: item.productId,
        variants: { $elemMatch: { size: item.size, color: item.color } },
      },
      { $inc: { 'variants.$.stock': item.quantity } }
    );
  }
}

/**
 * Places a verified buyer or verified-guest order with anti-fake COD and server-side pricing.
 */
export async function placeOrder(authContext, payload) {
  const buyer = await resolveBuyerUser(authContext, payload);
  const shippingAddress = await resolveShippingAddress(buyer._id, payload);
  const { rawItems, couponCode, usedCart } = await resolveRawOrderItems(
    buyer._id,
    Boolean(authContext.user),
    payload
  );

  const orderItems = await buildOrderItemsAndVerifyPincode(
    rawItems,
    shippingAddress,
    payload.paymentMethod
  );

  const rawSubtotal = orderItems.reduce((sum, i) => sum + i.lineTotalInr, 0);
  const validatedCoupon = couponCode
    ? validateCouponForSubtotal(couponCode, rawSubtotal)
    : null;
  const pricing = calculateServerPricing(orderItems, validatedCoupon);

  if (payload.paymentMethod === 'COD') {
    await assertCodFraudGuards(buyer._id, pricing.totalInr);
  }

  await reserveStockAtomically(orderItems);

  let order;
  let gatewayMeta = null;
  try {
    const isCod = payload.paymentMethod === 'COD';
    const orderNumber = generateOrderNumber();

    if (!isCod) {
      gatewayMeta = await createGatewayOrder({
        amountInr: pricing.totalInr,
        receipt: orderNumber,
      });
    }

    order = await Order.create({
      orderNumber,
      userId: buyer._id,
      items: orderItems,
      subtotalInr: pricing.subtotalInr,
      discountInr: pricing.discountInr,
      shippingInr: pricing.shippingInr,
      totalInr: pricing.totalInr,
      couponCode: pricing.appliedCouponCode,
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'PENDING',
      ...(gatewayMeta?.gatewayOrderId
        ? { paymentGatewayOrderId: gatewayMeta.gatewayOrderId }
        : {}),
      isMobileVerifiedAtOrder: true,
      orderStatus: 'Placed',
      trackingHistory: [
        {
          status: 'Placed',
          note: isCod
            ? 'COD order confirmed after mobile verification'
            : 'Order created, awaiting online payment verification',
        },
      ],
      shippingAddress,
    });
  } catch (err) {
    await restoreStock(orderItems);
    throw err;
  }

  if (usedCart) {
    await Cart.updateOne(
      { userId: buyer._id },
      { $set: { items: [], appliedCouponCode: null } }
    );
  }

  const notifications = await dispatchBuyerNotification({
    userId: buyer._id,
    mobile: buyer.mobile,
    email: buyer.email,
    type: 'order',
    title: `Order ${order.orderNumber} Placed`,
    message: `Your Push Limit order of Rs. ${order.totalInr} (${order.paymentMethod}) has been placed.`,
    orderNumber: order.orderNumber,
  });

  const earnedPoints = Math.max(10, Math.floor(order.totalInr / 100) * 10);
  await User.updateOne({ _id: buyer._id }, { $inc: { loyaltyPoints: earnedPoints } });

  const orderObj = order.toObject();
  delete orderObj.paymentGatewayPaymentId;

  return {
    order: orderObj,
    earnedLoyaltyPoints: earnedPoints,
    paymentGateway: gatewayMeta,
    notifications,
  };
}

/**
 * Verifies online payment gateway HMAC-SHA256 signature before marking order PAID.
 */
export async function verifyOrderPayment(userId, orderId, payload) {
  assertObjectId(orderId, 'order ID');

  const order = await Order.findOne({ _id: orderId, userId }).select(
    '+paymentGatewayOrderId +paymentGatewayPaymentId'
  );
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  if (order.paymentMethod === 'COD') {
    throw new AppError(400, 'COD orders do not use online signature verification', 'INVALID_PAYMENT_METHOD');
  }

  if (order.paymentStatus === 'PAID') {
    return order.toObject();
  }

  if (order.paymentGatewayOrderId !== payload.gatewayOrderId) {
    throw new AppError(400, 'Gateway order ID mismatch', 'PAYMENT_ORDER_MISMATCH');
  }

  const isSigValid = verifyGatewaySignature({
    gatewayOrderId: payload.gatewayOrderId,
    gatewayPaymentId: payload.gatewayPaymentId,
    signature: payload.signature,
  });

  if (!isSigValid) {
    order.paymentStatus = 'FAILED';
    await order.save();
    throw new AppError(400, 'Payment signature verification failed', 'INVALID_PAYMENT_SIGNATURE');
  }

  order.paymentStatus = 'PAID';
  order.paymentGatewayPaymentId = payload.gatewayPaymentId;
  order.trackingHistory.push({
    status: order.orderStatus,
    note: `Online payment (${order.paymentMethod}) verified`,
  });
  await order.save();

  await dispatchBuyerNotification({
    userId: order.userId,
    mobile: order.shippingAddress?.phone,
    type: 'payment',
    title: `Payment Confirmed for ${order.orderNumber}`,
    message: `Rs. ${order.totalInr} received via ${order.paymentMethod}.`,
    orderNumber: order.orderNumber,
  });

  const safeOrder = order.toObject();
  delete safeOrder.paymentGatewayOrderId;
  delete safeOrder.paymentGatewayPaymentId;
  return safeOrder;
}

/**
 * Dev-only test payment completion so UPI/Card/NetBanking UI can be tested end-to-end
 * without live Razorpay keys. Strictly disabled in production.
 */
export async function completeDevTestPayment(userId, orderId) {
  if (env.NODE_ENV === 'production') {
    throw new AppError(403, 'Test payment simulator is disabled in production', 'FORBIDDEN');
  }
  assertObjectId(orderId, 'order ID');

  const order = await Order.findOne({ _id: orderId, userId }).select('+paymentGatewayOrderId');
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  if (!order.paymentGatewayOrderId) {
    throw new AppError(400, 'Order does not have an online gateway session', 'INVALID_PAYMENT_METHOD');
  }

  const fakePaymentId = `pay_dev_${crypto.randomBytes(6).toString('hex')}`;
  const signature = signGatewayPayload(order.paymentGatewayOrderId, fakePaymentId);

  return verifyOrderPayment(userId, orderId, {
    gatewayOrderId: order.paymentGatewayOrderId,
    gatewayPaymentId: fakePaymentId,
    signature,
  });
}

/**
 * Processes Razorpay/Gateway payment webhook after verifying X-Razorpay-Signature.
 */
export async function handleGatewayWebhook(rawBody, signatureHeader) {
  if (!signatureHeader || !verifyWebhookSignature(rawBody, signatureHeader)) {
    throw new AppError(401, 'Invalid webhook signature', 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = JSON.parse(rawBody);
  const paymentEntity = event?.payload?.payment?.entity;
  if (!paymentEntity?.order_id || !paymentEntity?.id) {
    return { ignored: true };
  }

  const order = await Order.findOne({ paymentGatewayOrderId: paymentEntity.order_id }).select(
    '+paymentGatewayOrderId +paymentGatewayPaymentId'
  );
  if (!order) {
    return { ignored: true };
  }

  if (event.event === 'payment.captured' && order.paymentStatus !== 'PAID') {
    order.paymentStatus = 'PAID';
    order.paymentGatewayPaymentId = paymentEntity.id;
    order.trackingHistory.push({
      status: order.orderStatus,
      note: 'Payment captured via gateway webhook',
    });
    await order.save();
  }

  return { processed: true, orderNumber: order.orderNumber };
}

export async function listBuyerOrders(userId) {
  return Order.find({ userId }).sort({ createdAt: -1 }).lean();
}

export async function getBuyerOrder(userId, orderId) {
  assertObjectId(orderId, 'order ID');
  const order = await Order.findOne({ _id: orderId, userId });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  return order;
}

export async function getOrderTrackingDetails(userId, orderId) {
  const order = await getBuyerOrder(userId, orderId);
  const activeStageIndex = TRACKING_STAGES.indexOf(order.orderStatus);
  const returnEligible = order.isReturnEligible(env.RETURN_WINDOW_DAYS);

  let deadlineAt = null;
  let daysRemaining = 0;
  if (order.deliveredAt) {
    deadlineAt = new Date(
      order.deliveredAt.getTime() + env.RETURN_WINDOW_DAYS * MS_IN_DAY
    );
    daysRemaining = Math.max(
      0,
      Math.ceil((deadlineAt.getTime() - Date.now()) / MS_IN_DAY)
    );
  }

  return {
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    stages: TRACKING_STAGES.map((label, idx) => ({
      stage: label,
      completed: activeStageIndex >= idx,
      current: activeStageIndex === idx,
    })),
    trackingHistory: order.trackingHistory,
    deliveredAt: order.deliveredAt,
    returnEligibility: {
      eligible: returnEligible,
      windowDays: env.RETURN_WINDOW_DAYS,
      deadlineAt,
      daysRemaining,
    },
  };
}

export async function getOrderInvoiceData(userId, orderId) {
  const order = await getBuyerOrder(userId, orderId);
  const user = await User.findById(userId).select('name mobile email').lean();

  const taxableValueInr = Number((order.totalInr / 1.12).toFixed(2));
  const gstInr = Number((order.totalInr - taxableValueInr).toFixed(2));

  return {
    invoiceNumber: `INV-${order.orderNumber}`,
    orderNumber: order.orderNumber,
    issuedAt: order.createdAt,
    seller: {
      brand: 'Push Limit',
      gstin: '29AABCP1234K1Z5',
      supportEmail: 'support@pushlimit.in',
    },
    buyer: {
      name: user?.name || order.shippingAddress.name,
      mobile: user?.mobile || order.shippingAddress.phone,
      email: user?.email || null,
    },
    shippingAddress: order.shippingAddress,
    items: order.items,
    summary: {
      subtotalInr: order.subtotalInr,
      discountInr: order.discountInr,
      shippingInr: order.shippingInr,
      taxableValueInr,
      gstInr,
      totalInr: order.totalInr,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
    },
  };
}

export async function cancelBuyerOrder(userId, orderId) {
  const order = await getBuyerOrder(userId, orderId);

  if (!['Placed', 'Packed'].includes(order.orderStatus)) {
    throw new AppError(
      400,
      `Order cannot be cancelled once it is ${order.orderStatus}`,
      'ORDER_CANNOT_CANCEL'
    );
  }

  order.orderStatus = 'Cancelled';
  if (order.paymentStatus === 'PAID') {
    order.paymentStatus = 'REFUNDED';
  }
  order.trackingHistory.push({
    status: 'Cancelled',
    note: 'Cancelled by buyer',
  });
  await order.save();
  await restoreStock(order.items);

  return order.toObject();
}

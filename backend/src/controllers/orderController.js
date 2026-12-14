import {
  cancelBuyerOrder,
  completeDevTestPayment,
  getBuyerOrder,
  getOrderInvoiceData,
  getOrderTrackingDetails,
  handleGatewayWebhook,
  listBuyerOrders,
  placeOrder,
  verifyOrderPayment,
} from '../services/orderService.js';

export async function handlePlaceOrder(req, res, next) {
  try {
    const result = await placeOrder(
      { user: req.user, guestCheckout: req.guestCheckout },
      req.body
    );
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleVerifyPayment(req, res, next) {
  try {
    const order = await verifyOrderPayment(req.user._id, req.params.orderId, req.body);
    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleListOrders(req, res, next) {
  try {
    const orders = await listBuyerOrders(req.user._id);
    return res.status(200).json({ success: true, data: { orders } });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetOrder(req, res, next) {
  try {
    const order = await getBuyerOrder(req.user._id, req.params.orderId);
    return res.status(200).json({ success: true, data: { order } });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetOrderTracking(req, res, next) {
  try {
    const tracking = await getOrderTrackingDetails(req.user._id, req.params.orderId);
    return res.status(200).json({ success: true, data: { tracking } });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetOrderInvoice(req, res, next) {
  try {
    const invoice = await getOrderInvoiceData(req.user._id, req.params.orderId);
    return res.status(200).json({ success: true, data: { invoice } });
  } catch (err) {
    return next(err);
  }
}

export async function handleCancelOrder(req, res, next) {
  try {
    const order = await cancelBuyerOrder(req.user._id, req.params.orderId);
    return res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleDevCompletePayment(req, res, next) {
  try {
    const order = await completeDevTestPayment(req.user._id, req.params.orderId);
    return res.status(200).json({
      success: true,
      message: 'Test online payment verified & captured',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handlePaymentWebhook(req, res, next) {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);
    const result = await handleGatewayWebhook(rawBody, signature);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Notification, Order, Product, User } from '../models/index.js';
import { signWebhookPayload } from '../services/paymentService.js';
import { hashPassword } from '../utils/crypto.js';
import { signAccessToken } from '../utils/jwt.js';

const TEST_MOBILE = '9555444331';
const TEST_SLUG = 'push-limit-day8-gateway-tee';

async function apiReq(baseUrl, method, path, { token, headers = {}, body } = {}) {
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined) reqHeaders['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  console.log('🔍 Running Push Limit Day 8 Gateways, Webhooks & Notifications Verification...\n');
  await connectDB();

  await User.deleteMany({ mobile: TEST_MOBILE });
  await Product.deleteMany({ slug: TEST_SLUG });

  const pwHash = await hashPassword('PushLimit@123');
  const user = await User.create({
    name: 'Gateway Tester',
    mobile: TEST_MOBILE,
    email: 'day8.gateway@pushlimit.in',
    passwordHash: pwHash,
    isMobileVerified: true,
  });

  const product = await Product.create({
    title: 'Push Limit Day 8 Tee',
    slug: TEST_SLUG,
    category: 'T-Shirts',
    priceInr: 1000,
    mrpInr: 1500,
    variants: [{ size: 'M', color: 'Blue', sku: 'PL-D8-M-BLU', stock: 10 }],
    codAllowed: true,
  });

  const token = signAccessToken(user);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const addr = {
      name: 'Gateway Tester',
      phone: TEST_MOBILE,
      houseStreet: '10 Residency Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560025',
      type: 'home',
    };

    // 1. Place UPI order -> receives paymentGateway metadata + saves notification
    const upiRes = await apiReq(baseUrl, 'POST', '/api/buyer/orders', {
      token,
      body: {
        shippingAddress: addr,
        items: [{ productId: String(product._id), size: 'M', color: 'Blue', quantity: 1 }],
        paymentMethod: 'UPI',
      },
    });
    assert.equal(upiRes.status, 201);
    assert.ok(upiRes.data.data.paymentGateway?.gatewayOrderId);
    const order1Id = upiRes.data.data.order._id;

    // 2. Complete dev test payment -> flips to PAID & logs payment notification
    const payRes = await apiReq(
      baseUrl,
      'POST',
      `/api/buyer/orders/${order1Id}/dev-complete-payment`,
      { token }
    );
    assert.equal(payRes.status, 200);
    assert.equal(payRes.data.data.order.paymentStatus, 'PAID');

    const notifRes = await apiReq(baseUrl, 'GET', '/api/buyer/notifications', { token });
    assert.equal(notifRes.status, 200);
    assert.equal(notifRes.data.data.notifications.length, 2);
    console.log('✅ Gateway order initialization, dev test capture & notifications verified');

    // 3. Place CARD order + verify Payment Webhook HMAC security
    const cardRes = await apiReq(baseUrl, 'POST', '/api/buyer/orders', {
      token,
      body: {
        shippingAddress: addr,
        items: [{ productId: String(product._id), size: 'M', color: 'Blue', quantity: 1 }],
        paymentMethod: 'CARD',
      },
    });
    assert.equal(cardRes.status, 201);
    const cardGatewayOrderId = cardRes.data.data.paymentGateway.gatewayOrderId;
    const cardOrderId = cardRes.data.data.order._id;

    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_webhook_999',
            order_id: cardGatewayOrderId,
          },
        },
      },
    });

    // Bad webhook signature rejected
    const badWebhook = await apiReq(baseUrl, 'POST', '/api/orders/webhook/payment', {
      headers: { 'x-razorpay-signature': '0'.repeat(64) },
      body: webhookBody,
    });
    assert.equal(badWebhook.status, 401);

    // Valid webhook signature accepted -> marks order PAID
    const validWebhookSig = signWebhookPayload(webhookBody);
    const goodWebhook = await apiReq(baseUrl, 'POST', '/api/orders/webhook/payment', {
      headers: { 'x-razorpay-signature': validWebhookSig },
      body: webhookBody,
    });
    assert.equal(goodWebhook.status, 200);
    assert.equal(goodWebhook.data.data.processed, true);

    const updatedCardOrder = await Order.findById(cardOrderId).lean();
    assert.equal(updatedCardOrder.paymentStatus, 'PAID');
    console.log('✅ Payment webhook HMAC-SHA256 verification & capture verified\n');
    console.log('🎉 Day 8 verification passed completely!');
  } finally {
    await Notification.deleteMany({ userId: user._id });
    await Order.deleteMany({ userId: user._id });
    await User.deleteMany({ _id: user._id });
    await Product.deleteMany({ _id: product._id });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('❌ Day 8 verification failed:', err);
  process.exit(1);
});

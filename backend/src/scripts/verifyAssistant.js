import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Notification, Order, Product, SupportTicket, User } from '../models/index.js';
import { hashPassword } from '../utils/crypto.js';
import { signAccessToken } from '../utils/jwt.js';

const USER_A_MOBILE = '9222111001';
const USER_B_MOBILE = '9222111002';
const TEST_SLUG = 'push-limit-assistant-verify-tee';

async function apiReq(baseUrl, method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  console.log('🔍 Running Push Limit AI Assistant Security & Intent Verification...\n');
  await connectDB();

  await User.deleteMany({ mobile: { $in: [USER_A_MOBILE, USER_B_MOBILE] } });
  await Product.deleteMany({ slug: TEST_SLUG });

  const pwHash = await hashPassword('PushLimit@123');
  const userA = await User.create({
    name: 'Assistant Buyer A',
    mobile: USER_A_MOBILE,
    passwordHash: pwHash,
    isMobileVerified: true,
    loyaltyPoints: 120,
  });
  const userB = await User.create({
    name: 'Assistant Buyer B',
    mobile: USER_B_MOBILE,
    passwordHash: pwHash,
    isMobileVerified: true,
  });

  const product = await Product.create({
    title: 'Push Limit Assistant Test Tee',
    slug: TEST_SLUG,
    category: 'T-Shirts',
    priceInr: 1200,
    mrpInr: 1600,
    variants: [{ size: 'M', color: 'Black', sku: 'PL-AI-M-BLK', stock: 5 }],
    codAllowed: true,
  });

  const tokenA = signAccessToken(userA);
  const tokenB = signAccessToken(userB);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Guest asking to track order -> prompts login (does NOT leak any order)
    const guestTrack = await apiReq(baseUrl, 'POST', '/api/assistant/chat', {
      body: { message: 'Track my latest order' },
    });
    assert.equal(guestTrack.status, 200);
    assert.equal(guestTrack.data.data.actions[0].type, 'OPEN_AUTH');

    // 2. Guest pincode check directly in chat -> works!
    const guestPin = await apiReq(baseUrl, 'POST', '/api/assistant/chat', {
      body: { message: 'Check pincode 560038' },
    });
    assert.equal(guestPin.status, 200);
    assert.match(guestPin.data.data.reply, /560038/);
    console.log('✅ Guest assistant login prompt & live pincode check verified');

    // 3. Buyer A places an order -> asks assistant to track -> gets exact order + CANCEL_ORDER action
    const ordRes = await apiReq(baseUrl, 'POST', '/api/buyer/orders', {
      token: tokenA,
      body: {
        shippingAddress: {
          name: 'Assistant Buyer A',
          phone: USER_A_MOBILE,
          houseStreet: '12 Residency Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
          type: 'home',
        },
        items: [{ productId: String(product._id), size: 'M', color: 'Black', quantity: 1 }],
        paymentMethod: 'COD',
      },
    });
    assert.equal(ordRes.status, 201);
    const orderNumA = ordRes.data.data.order.orderNumber;

    const trackA = await apiReq(baseUrl, 'POST', '/api/assistant/chat', {
      token: tokenA,
      body: { message: 'Mera order kahan hai?' },
    });
    assert.equal(trackA.status, 200);
    assert.ok(trackA.data.data.reply.includes(orderNumA));
    assert.ok(trackA.data.data.actions.some((a) => a.type === 'CANCEL_ORDER'));

    // 4. IDOR Check: Buyer B asks about Buyer A's orderNumber -> MUST NOT leak Buyer A's order!
    const trackB = await apiReq(baseUrl, 'POST', '/api/assistant/chat', {
      token: tokenB,
      body: { message: `Track ${orderNumA}` },
    });
    assert.equal(trackB.status, 200);
    assert.equal(trackB.data.data.reply.includes(orderNumA), false);
    console.log('✅ Buyer-scoped live tracking & cross-user IDOR isolation verified');

    // 5. Escalate to support ticket directly from AI Assistant
    const escalate = await apiReq(baseUrl, 'POST', '/api/assistant/escalate', {
      token: tokenA,
      body: { summary: 'Need expedited courier pickup for my order', orderNumber: orderNumA },
    });
    assert.equal(escalate.status, 201);
    assert.equal(escalate.data.data.ticket.status, 'Open');
    console.log('✅ AI Assistant escalation to SupportTicket verified\n');
    console.log('🎉 AI Assistant verification passed completely!');
  } finally {
    await SupportTicket.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await Notification.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await Order.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await User.deleteMany({ _id: { $in: [userA._id, userB._id] } });
    await Product.deleteMany({ _id: product._id });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('❌ Assistant verification failed:', err);
  process.exit(1);
});

import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  Address,
  Cart,
  Order,
  Otp,
  Product,
  ReturnRequest,
  User,
  Wishlist,
} from '../models/index.js';
import { removeSafeLocalUpload } from '../utils/uploadSecurity.js';

const TEST_MOBILE = '9666555441';
const TEST_EMAIL = 'day7.audit@pushlimit.in';
const TEST_PRODUCT_SLUG = 'push-limit-day7-e2e-hoodie';

async function apiReq(baseUrl, method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, headers: res.headers, data };
}

async function run() {
  console.log('🔍 Running Push Limit Day 7 Full Security Audit & E2E Lifecycle...\n');
  await connectDB();

  await User.deleteMany({ $or: [{ mobile: TEST_MOBILE }, { email: TEST_EMAIL }] });
  await Otp.deleteMany({ mobile: TEST_MOBILE });
  await Product.deleteMany({ slug: TEST_PRODUCT_SLUG });

  const product = await Product.create({
    title: 'Push Limit Day 7 Audit Hoodie',
    slug: TEST_PRODUCT_SLUG,
    category: 'Hoodies',
    priceInr: 1600,
    mrpInr: 2400,
    variants: [{ size: 'L', color: 'Black', sku: 'PL-D7-L-BLK', stock: 5 }],
    codAllowed: true,
  });

  const uploadedPaths = [];
  let createdUserId = null;

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. All buyer endpoints MUST reject unauthenticated requests
    const protectedEndpoints = [
      ['GET', '/api/buyer/profile'],
      ['GET', '/api/buyer/addresses'],
      ['GET', '/api/buyer/cart'],
      ['GET', '/api/buyer/wishlist'],
      ['GET', '/api/buyer/orders'],
      ['GET', '/api/buyer/returns'],
    ];
    for (const [method, path] of protectedEndpoints) {
      const res = await apiReq(baseUrl, method, path);
      assert.equal(res.status, 401, `${method} ${path} should require auth`);
    }
    console.log('✅ All 6 buyer resource routes reject unauthenticated access (401)');

    // 2. NoSQL injection & Path traversal security checks
    const nosqlLogin = await apiReq(baseUrl, 'POST', '/api/auth/login', {
      body: { identifier: { $gt: '' }, password: { $ne: null } },
    });
    assert.equal(nosqlLogin.status, 400);

    const traversalRes = await fetch(`${baseUrl}/uploads/../.env`);
    assert.ok(traversalRes.status === 403 || traversalRes.status === 404);
    assert.equal(traversalRes.headers.get('x-powered-by'), null);
    assert.equal(traversalRes.headers.get('x-frame-options'), 'DENY');
    console.log('✅ NoSQL injection, path traversal, and security headers verified');

    // 3. Minimal OTP Signup + Mass Assignment Guard
    const otpSend = await apiReq(baseUrl, 'POST', '/api/auth/otp/send', {
      body: { mobile: TEST_MOBILE, purpose: 'signup' },
    });
    assert.equal(otpSend.status, 200);

    const signup = await apiReq(baseUrl, 'POST', '/api/auth/otp/verify', {
      body: {
        mobile: TEST_MOBILE,
        purpose: 'signup',
        otp: otpSend.data.data.devOtp,
        name: 'Audit Buyer',
        email: TEST_EMAIL,
        role: 'admin',
        tokenVersion: 999,
      },
    });
    assert.equal(signup.status, 201);
    const token = signup.data.data.accessToken;
    createdUserId = signup.data.data.user._id;
    assert.equal(signup.data.data.user.role, 'buyer');
    assert.equal(signup.data.data.user.tokenVersion, 0);
    console.log('✅ Minimal OTP signup & mass-assignment role escalation blocked');

    // 4. Profile Avatar Upload + Address + Wishlist -> Move to Cart -> Coupon -> COD Order
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48,
      0x44, 0x52,
    ]);
    const avatarForm = new FormData();
    avatarForm.append('avatar', new Blob([pngBytes], { type: 'image/png' }), 'me.png');
    const avatarRes = await fetch(`${baseUrl}/api/buyer/profile/avatar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: avatarForm,
    });
    assert.equal(avatarRes.status, 200);
    const avatarJson = await avatarRes.json();
    uploadedPaths.push(avatarJson.data.user.avatarUrl);

    const addrRes = await apiReq(baseUrl, 'POST', '/api/buyer/addresses', {
      token,
      body: {
        name: 'Audit Buyer',
        phone: TEST_MOBILE,
        houseStreet: '88 Koramangala 4th Block',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560034',
        type: 'home',
      },
    });
    assert.equal(addrRes.status, 201);

    const wishRes = await apiReq(baseUrl, 'POST', `/api/buyer/wishlist/${product._id}`, {
      token,
    });
    assert.equal(wishRes.status, 200);

    const moveRes = await apiReq(
      baseUrl,
      'POST',
      `/api/buyer/wishlist/${product._id}/move-to-cart`,
      {
        token,
        body: { size: 'L', color: 'Black', quantity: 1 },
      }
    );
    assert.equal(moveRes.status, 200);

    const couponRes = await apiReq(baseUrl, 'POST', '/api/buyer/cart/coupon', {
      token,
      body: { couponCode: 'PUSHLIMIT10' },
    });
    assert.equal(couponRes.status, 200);
    assert.equal(couponRes.data.data.cart.totalInr, 1440);

    const orderRes = await apiReq(baseUrl, 'POST', '/api/buyer/orders', {
      token,
      body: {
        addressId: addrRes.data.data.address._id,
        paymentMethod: 'COD',
      },
    });
    assert.equal(orderRes.status, 201);
    const order = orderRes.data.data.order;
    assert.equal(order.totalInr, 1440);

    // 5. Tracking + Invoice + Delivered + 7-Day Return Request
    const trackRes = await apiReq(
      baseUrl,
      'GET',
      `/api/buyer/orders/${order._id}/tracking`,
      { token }
    );
    assert.equal(trackRes.status, 200);

    const invRes = await apiReq(
      baseUrl,
      'GET',
      `/api/buyer/orders/${order._id}/invoice`,
      { token }
    );
    assert.equal(invRes.status, 200);
    assert.equal(invRes.data.data.invoice.summary.totalInr, 1440);

    await Order.updateOne(
      { _id: order._id },
      {
        $set: {
          orderStatus: 'Delivered',
          deliveredAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      }
    );

    const retForm = new FormData();
    retForm.append('orderId', String(order._id));
    retForm.append('orderItemId', String(order.items[0]._id));
    retForm.append('type', 'return');
    retForm.append('reason', 'Quality not as expected');
    retForm.append('photos', new Blob([pngBytes], { type: 'image/png' }), 'proof.png');

    const retRes = await fetch(`${baseUrl}/api/buyer/returns`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: retForm,
    });
    assert.equal(retRes.status, 201);
    const retJson = await retRes.json();
    uploadedPaths.push(...retJson.data.returnRequest.photos);
    console.log('✅ Full Buyer Phase 1 E2E Lifecycle (Signup → Order → Tracking → Return) passed!\n');
    console.log('🎉 Day 7 Security Audit & E2E verification passed completely!');
  } finally {
    for (const p of uploadedPaths) {
      await removeSafeLocalUpload(p);
    }
    if (createdUserId) {
      await ReturnRequest.deleteMany({ userId: createdUserId });
      await Order.deleteMany({ userId: createdUserId });
      await Address.deleteMany({ userId: createdUserId });
      await Cart.deleteMany({ userId: createdUserId });
      await Wishlist.deleteMany({ userId: createdUserId });
      await User.deleteMany({ _id: createdUserId });
    }
    await Otp.deleteMany({ mobile: TEST_MOBILE });
    await Product.deleteMany({ _id: product._id });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('❌ Day 7 audit failed:', err);
  process.exit(1);
});

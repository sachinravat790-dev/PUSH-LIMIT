import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Notification, Order, Product, Review, User } from '../models/index.js';
import { hashPassword } from '../utils/crypto.js';
import { signAccessToken } from '../utils/jwt.js';

const USER_A_MOBILE = '9444333221';
const USER_B_MOBILE = '9444333222';
const TEST_SLUG = 'push-limit-day9-review-hoodie';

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
  console.log('🔍 Running Push Limit Day 9 Rewards, Reviews & Notifications Verification...\n');
  await connectDB();

  await User.deleteMany({ mobile: { $in: [USER_A_MOBILE, USER_B_MOBILE] } });
  await Product.deleteMany({ slug: TEST_SLUG });

  const pwHash = await hashPassword('PushLimit@123');
  const userA = await User.create({
    name: 'Reviewer Alpha',
    mobile: USER_A_MOBILE,
    passwordHash: pwHash,
    isMobileVerified: true,
    loyaltyPoints: 50,
  });
  const userB = await User.create({
    name: 'NonBuyer Beta',
    mobile: USER_B_MOBILE,
    passwordHash: pwHash,
    isMobileVerified: true,
  });

  const product = await Product.create({
    title: 'Push Limit Day 9 Hoodie',
    slug: TEST_SLUG,
    category: 'Hoodies',
    priceInr: 1500,
    mrpInr: 2200,
    variants: [{ size: 'L', color: 'Black', sku: 'PL-D9-L-BLK', stock: 5 }],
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
    // 1. Rewards before order (50 welcome points + Bronze + coupons)
    const rew1 = await apiReq(baseUrl, 'GET', '/api/buyer/rewards', { token: tokenA });
    assert.equal(rew1.status, 200);
    assert.equal(rew1.data.data.rewards.loyaltyPoints, 50);
    assert.equal(rew1.data.data.rewards.tier, 'Bronze');
    assert.ok(rew1.data.data.rewards.availableCoupons.length >= 2);

    // 2. Non-buyer CANNOT write a fake review (403 VERIFIED_PURCHASE_REQUIRED)
    const fakeReview = await apiReq(baseUrl, 'POST', '/api/buyer/reviews', {
      token: tokenB,
      body: {
        productId: String(product._id),
        rating: 1,
        comment: 'Fake review without purchasing!',
      },
    });
    assert.equal(fakeReview.status, 403);
    console.log('✅ Rewards endpoint & fake non-buyer review block verified');

    // 3. Buyer A places COD order -> earns 150 loyalty points (total 200 = Silver!) + Notification
    const ordRes = await apiReq(baseUrl, 'POST', '/api/buyer/orders', {
      token: tokenA,
      body: {
        shippingAddress: {
          name: 'Reviewer Alpha',
          phone: USER_A_MOBILE,
          houseStreet: '42 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
          type: 'home',
        },
        items: [{ productId: String(product._id), size: 'L', color: 'Black', quantity: 1 }],
        paymentMethod: 'COD',
      },
    });
    assert.equal(ordRes.status, 201);
    assert.equal(ordRes.data.data.earnedLoyaltyPoints, 150);

    const rew2 = await apiReq(baseUrl, 'GET', '/api/buyer/rewards', { token: tokenA });
    assert.equal(rew2.data.data.rewards.loyaltyPoints, 200);
    assert.equal(rew2.data.data.rewards.tier, 'Silver');
    console.log('✅ Order loyalty points accrual & tier upgrade (Bronze -> Silver) verified');

    // 4. Buyer A submits verified review + public listing + IDOR delete block
    const revRes = await apiReq(baseUrl, 'POST', '/api/buyer/reviews', {
      token: tokenA,
      body: {
        productId: String(product._id),
        rating: 5,
        title: 'Solid quality!',
        comment: 'Super warm 420 GSM fleece and fast delivery.',
      },
    });
    assert.equal(revRes.status, 201);
    const reviewId = revRes.data.data.review._id;

    const pubReviews = await apiReq(
      baseUrl,
      'GET',
      `/api/products/${product._id}/reviews`
    );
    assert.equal(pubReviews.status, 200);
    assert.equal(pubReviews.data.data.averageRating, 5);
    assert.equal(pubReviews.data.data.totalCount, 1);

    const idorDelReview = await apiReq(baseUrl, 'DELETE', `/api/buyer/reviews/${reviewId}`, {
      token: tokenB,
    });
    assert.equal(idorDelReview.status, 404);
    console.log('✅ Verified purchase review, public rating & review IDOR block verified');

    // 5. Notifications read & mark-all-read
    const notif1 = await apiReq(baseUrl, 'GET', '/api/buyer/notifications', { token: tokenA });
    assert.equal(notif1.status, 200);
    assert.equal(notif1.data.data.unreadCount, 1);

    const readAll = await apiReq(baseUrl, 'PATCH', '/api/buyer/notifications/read-all', {
      token: tokenA,
    });
    assert.equal(readAll.status, 200);
    assert.equal(readAll.data.data.unreadCount, 0);
    console.log('✅ Notifications unread count & mark-all-read verified\n');
    console.log('🎉 Day 9 verification passed completely!');
  } finally {
    await Review.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await Notification.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await Order.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await User.deleteMany({ _id: { $in: [userA._id, userB._id] } });
    await Product.deleteMany({ _id: product._id });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('❌ Day 9 verification failed:', err);
  process.exit(1);
});

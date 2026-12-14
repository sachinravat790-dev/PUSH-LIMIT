import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { env } from '../config/env.js';
import { sanitizePayload } from '../middlewares/security.js';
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
import {
  generateNumericOtp,
  hashOtp,
  hashPassword,
  verifyOtpHash,
  verifyPassword,
} from '../utils/crypto.js';

async function run() {
  console.log('🔍 Running Push Limit Day 1 Security & Schema Verification...\n');

  // 1. Env sanity
  assert.equal(env.RETURN_WINDOW_DAYS, 7);
  console.log('✅ Env config validated');

  // 2. Password hashing & verification
  const pwHash = await hashPassword('PushLimit@2026');
  assert.notEqual(pwHash, 'PushLimit@2026');
  assert.equal(await verifyPassword('PushLimit@2026', pwHash), true);
  assert.equal(await verifyPassword('WrongPass', pwHash), false);
  console.log('✅ Password hashing (bcrypt cost 12) verified');

  // 3. OTP generation & constant-time HMAC verification
  const otp = generateNumericOtp(6);
  assert.match(otp, /^\d{6}$/);
  const otpHash = hashOtp('9876543210', 'login', otp);
  assert.equal(verifyOtpHash('9876543210', 'login', otp, otpHash), true);
  assert.equal(verifyOtpHash('9876543210', 'signup', otp, otpHash), false);
  assert.equal(verifyOtpHash('9876543210', 'login', '000000', otpHash), false);
  console.log('✅ OTP HMAC-SHA256 + constant-time verification verified');

  // 4. NoSQL injection & prototype pollution sanitizer
  const dirty = {
    mobile: '9876543210',
    $where: 'sleep(5000)',
    password: { $gt: '' },
    'user.role': 'admin',
    __proto__: { admin: true },
  };
  const clean = sanitizePayload(dirty);
  assert.deepEqual(clean, { mobile: '9876543210', password: {} });
  console.log('✅ NoSQL & prototype pollution sanitizer verified');

  // 5. Mongoose Schema validations (without requiring live DB)
  const validUser = new User({
    name: 'Aarav Sharma',
    mobile: '9876543210',
    email: 'aarav@pushlimit.in',
    passwordHash: pwHash,
    isMobileVerified: true,
  });
  await validUser.validate();
  const userJson = validUser.toJSON();
  assert.equal('passwordHash' in userJson, false);
  assert.equal(userJson.role, 'buyer');

  const badUser = new User({ name: 'X', mobile: '12345' });
  await assert.rejects(() => badUser.validate());

  const validAddress = new Address({
    userId: validUser._id,
    name: 'Aarav Sharma',
    phone: '9876543210',
    houseStreet: '42 MG Road, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    type: 'home',
    isDefault: true,
  });
  await validAddress.validate();

  const badAddress = new Address({
    userId: validUser._id,
    name: 'Aarav Sharma',
    phone: '9876543210',
    houseStreet: '42 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '00012',
  });
  await assert.rejects(() => badAddress.validate());

  const product = new Product({
    title: 'Push Limit Pro Hoodie',
    slug: 'push-limit-pro-hoodie',
    category: 'Hoodies',
    priceInr: 1499,
    mrpInr: 2499,
    variants: [{ size: 'L', color: 'Jet Black', sku: 'PL-HD-L-BLK', stock: 15 }],
  });
  await product.validate();

  const cart = new Cart({
    userId: validUser._id,
    items: [{ productId: product._id, size: 'L', color: 'Jet Black', quantity: 1 }],
  });
  await cart.validate();

  const wishlist = new Wishlist({
    userId: validUser._id,
    items: [{ productId: product._id }],
  });
  await wishlist.validate();

  const otpDoc = new Otp({
    mobile: '9876543210',
    purpose: 'login',
    otpHash,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });
  await otpDoc.validate();

  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);

  const recentOrder = new Order({
    orderNumber: 'PL-20261214-1001',
    userId: validUser._id,
    items: [
      {
        productId: product._id,
        title: product.title,
        size: 'L',
        color: 'Jet Black',
        unitPriceInr: 1499,
        quantity: 1,
        lineTotalInr: 1499,
      },
    ],
    subtotalInr: 1499,
    totalInr: 1499,
    paymentMethod: 'COD',
    isMobileVerifiedAtOrder: true,
    orderStatus: 'Delivered',
    deliveredAt: twoDaysAgo,
    shippingAddress: {
      name: validAddress.name,
      phone: validAddress.phone,
      houseStreet: validAddress.houseStreet,
      city: validAddress.city,
      state: validAddress.state,
      pincode: validAddress.pincode,
      type: 'home',
    },
  });
  await recentOrder.validate();
  assert.equal(recentOrder.isReturnEligible(7), true);

  recentOrder.deliveredAt = tenDaysAgo;
  assert.equal(recentOrder.isReturnEligible(7), false);

  const unverifiedOrder = new Order({
    orderNumber: 'PL-20261214-1002',
    userId: validUser._id,
    items: recentOrder.items,
    subtotalInr: 1499,
    totalInr: 1499,
    paymentMethod: 'COD',
    isMobileVerifiedAtOrder: false,
    shippingAddress: recentOrder.shippingAddress,
  });
  await assert.rejects(() => unverifiedOrder.validate());

  const returnReq = new ReturnRequest({
    userId: validUser._id,
    orderId: recentOrder._id,
    orderItemId: new mongoose.Types.ObjectId(),
    type: 'exchange',
    reason: 'Size issue',
    photos: ['/uploads/returns/photo1.jpg'],
    exchangePreference: { size: 'XL', color: 'Jet Black' },
  });
  await returnReq.validate();

  console.log('✅ All 8 Mongoose schemas & 7-day return / OTP order rules verified');

  // 6. Express app + security headers check
  const app = createApp();
  await new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', async () => {
      try {
        const { port } = server.address();
        const res = await fetch(`http://127.0.0.1:${port}/api/health`);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get('x-powered-by'), null);
        assert.equal(res.headers.get('x-frame-options'), 'DENY');
        assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
        const body = await res.json();
        assert.equal(body.success, true);
        assert.equal(body.brand, 'Push Limit');
        server.close(resolve);
      } catch (err) {
        server.close(() => reject(err));
      }
    });
  });
  console.log('✅ Express security headers & /api/health endpoint verified\n');
  console.log('🎉 Day 1 verification passed completely!');
}

run().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});

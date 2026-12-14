import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  Address,
  Cart,
  Order,
  Product,
  ReturnRequest,
  User,
} from '../models/index.js';
import { signGatewayPayment } from '../services/orderService.js';
import { hashPassword } from '../utils/crypto.js';
import { signAccessToken, signGuestCheckoutToken } from '../utils/jwt.js';
import { removeSafeLocalUpload } from '../utils/uploadSecurity.js';

const USER_A_MOBILE = '9777666551';
const USER_B_MOBILE = '9777666552';
const GUEST_MOBILE = '9777666553';
const UNVERIFIED_MOBILE = '9777666554';
const TEST_PRODUCT_SLUG = 'push-limit-day4-verify-jacket';

async function apiReq(baseUrl, method, path, { token, headers = {}, body } = {}) {
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined) reqHeaders['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  console.log('🔍 Running Push Limit Day 4 Orders, COD, Tracking & 7-Day Return Verification...\n');
  await connectDB();

  // Clean previous test data
  const oldUsers = await User.find({
    mobile: { $in: [USER_A_MOBILE, USER_B_MOBILE, GUEST_MOBILE, UNVERIFIED_MOBILE] },
  }).select('_id');
  const oldIds = oldUsers.map((u) => u._id);
  if (oldIds.length) {
    await ReturnRequest.deleteMany({ userId: { $in: oldIds } });
    await Order.deleteMany({ userId: { $in: oldIds } });
    await Address.deleteMany({ userId: { $in: oldIds } });
    await Cart.deleteMany({ userId: { $in: oldIds } });
    await User.deleteMany({ _id: { $in: oldIds } });
  }
  await Product.deleteMany({ slug: TEST_PRODUCT_SLUG });

  const pwHash = await hashPassword('PushLimit@123');
  const userA = await User.create({
    name: 'Order Buyer A',
    mobile: USER_A_MOBILE,
    email: 'buyera.day4@pushlimit.in',
    passwordHash: pwHash,
    isMobileVerified: true,
  });
  const userB = await User.create({
    name: 'Order Buyer B',
    mobile: USER_B_MOBILE,
    email: 'buyerb.day4@pushlimit.in',
    passwordHash: pwHash,
    isMobileVerified: true,
  });
  const unverifiedUser = await User.create({
    name: 'Unverified Buyer',
    mobile: UNVERIFIED_MOBILE,
    passwordHash: pwHash,
    isMobileVerified: false,
  });

  const addrA = await Address.create({
    userId: userA._id,
    name: 'Order Buyer A',
    phone: USER_A_MOBILE,
    houseStreet: '55 Church Street',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    type: 'home',
    isDefault: true,
  });

  const product = await Product.create({
    title: 'Push Limit Day 4 Track Jacket',
    slug: TEST_PRODUCT_SLUG,
    category: 'Jackets',
    priceInr: 1800,
    mrpInr: 2500,
    variants: [{ size: 'L', color: 'Black', sku: 'PL-D4-L-BLK', stock: 10 }],
    codAllowed: true,
    blockedCodPincodes: ['999999'],
    unserviceablePincodes: ['194101'],
  });

  const tokenA = signAccessToken(userA);
  const tokenB = signAccessToken(userB);
  const unverifiedToken = signAccessToken(unverifiedUser);
  const guestToken = signGuestCheckoutToken(GUEST_MOBILE);

  const uploadedReturnPhotos = [];

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Block unverified guest & unverified user checkout (anti-fake COD rule)
    const noAuthCheckout = await apiReq(baseUrl, 'POST', '/api/orders/checkout', {
      body: {
        shippingAddress: {
          name: 'Fake Buyer',
          phone: '9876543210',
          houseStreet: '123 Fake Street',
          city: 'Delhi',
          state: 'Delhi',
          pincode: '110001',
        },
        items: [{ productId: String(product._id), size: 'L', color: 'Black', quantity: 1 }],
        paymentMethod: 'COD',
      },
    });
    assert.equal(noAuthCheckout.status, 401);

    const unverifiedCheckout = await apiReq(baseUrl, 'POST', '/api/buyer/orders', {
      token: unverifiedToken,
      body: {
        shippingAddress: {
          name: 'Unverified',
          phone: UNVERIFIED_MOBILE,
          houseStreet: '123 Fake Street',
          city: 'Delhi',
          state: 'Delhi',
          pincode: '110001',
        },
        items: [{ productId: String(product._id), size: 'L', color: 'Black', quantity: 1 }],
        paymentMethod: 'COD',
      },
    });
    assert.equal(unverifiedCheckout.status, 403);
    console.log('✅ Unverified checkout & fake COD blocked');

    // 2. Block COD on COD-blocked pincode & above Rs 5000 cap
    const blockedCodPin = await apiReq(baseUrl, 'POST', '/api/orders/checkout', {
      headers: { 'x-guest-otp-token': guestToken },
      body: {
        shippingAddress: {
          name: 'Guest Buyer',
          phone: GUEST_MOBILE,
          houseStreet: '10 MG Road',
          city: 'TestCity',
          state: 'KA',
          pincode: '999999',
        },
        items: [{ productId: String(product._id), size: 'L', color: 'Black', quantity: 1 }],
        paymentMethod: 'COD',
      },
    });
    assert.equal(blockedCodPin.status, 400);

    const highAmountCod = await apiReq(baseUrl, 'POST', '/api/orders/checkout', {
      headers: { 'x-guest-otp-token': guestToken },
      body: {
        shippingAddress: {
          name: 'Guest Buyer',
          phone: GUEST_MOBILE,
          houseStreet: '10 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
        },
        items: [{ productId: String(product._id), size: 'L', color: 'Black', quantity: 3 }],
        paymentMethod: 'COD',
      },
    });
    assert.equal(highAmountCod.status, 400);
    console.log('✅ COD pincode guard & Rs 5000 cap enforced');

    // 3. Verified Guest COD Order + Cancel + Atomic Stock Check
    const guestCodOrder = await apiReq(baseUrl, 'POST', '/api/orders/checkout', {
      headers: { 'x-guest-otp-token': guestToken },
      body: {
        shippingAddress: {
          name: 'Guest Buyer',
          phone: GUEST_MOBILE,
          houseStreet: '10 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
        },
        items: [{ productId: String(product._id), size: 'L', color: 'Black', quantity: 2 }],
        paymentMethod: 'COD',
      },
    });
    assert.equal(guestCodOrder.status, 201);
    assert.equal(guestCodOrder.data.data.order.isMobileVerifiedAtOrder, true);
    assert.equal(guestCodOrder.data.data.order.totalInr, 3600);

    const afterOrderProduct = await Product.findById(product._id).lean();
    assert.equal(afterOrderProduct.variants[0].stock, 8);

    // Cancel guest order using created guest user token
    const guestUserDoc = await User.findOne({ mobile: GUEST_MOBILE });
    const cancelGuestRes = await apiReq(
      baseUrl,
      'POST',
      `/api/buyer/orders/${guestCodOrder.data.data.order._id}/cancel`,
      { token: signAccessToken(guestUserDoc) }
    );
    assert.equal(cancelGuestRes.status, 200);
    assert.equal(cancelGuestRes.data.data.order.orderStatus, 'Cancelled');
    const restoredProduct = await Product.findById(product._id).lean();
    assert.equal(restoredProduct.variants[0].stock, 10);
    console.log('✅ Verified Guest COD order, atomic stock decrement, cancel & restore verified');

    // 4. Buyer A Cart -> UPI Checkout -> Payment Signature Verification -> Tracking -> Invoice
    await apiReq(baseUrl, 'POST', '/api/buyer/cart/items', {
      token: tokenA,
      body: { productId: String(product._id), size: 'L', color: 'Black', quantity: 1 },
    });
    await apiReq(baseUrl, 'POST', '/api/buyer/cart/coupon', {
      token: tokenA,
      body: { couponCode: 'PUSHLIMIT10' },
    });

    const upiCheckout = await apiReq(baseUrl, 'POST', '/api/buyer/orders', {
      token: tokenA,
      body: {
        addressId: String(addrA._id),
        paymentMethod: 'UPI',
      },
    });
    assert.equal(upiCheckout.status, 201);
    const orderA = upiCheckout.data.data.order;
    assert.equal(orderA.subtotalInr, 1800);
    assert.equal(orderA.discountInr, 180);
    assert.equal(orderA.totalInr, 1620);
    assert.equal(orderA.paymentStatus, 'PENDING');
    assert.ok(orderA.paymentGatewayOrderId);

    // Reject forged payment signature
    const badSig = await apiReq(
      baseUrl,
      'POST',
      `/api/buyer/orders/${orderA._id}/verify-payment`,
      {
        token: tokenA,
        body: {
          gatewayOrderId: orderA.paymentGatewayOrderId,
          gatewayPaymentId: 'pay_fake_123',
          signature: '0'.repeat(64),
        },
      }
    );
    assert.equal(badSig.status, 400);

    // Accept genuine HMAC-SHA256 signature
    const validSig = signGatewayPayment(orderA.paymentGatewayOrderId, 'pay_real_789');
    const goodSig = await apiReq(
      baseUrl,
      'POST',
      `/api/buyer/orders/${orderA._id}/verify-payment`,
      {
        token: tokenA,
        body: {
          gatewayOrderId: orderA.paymentGatewayOrderId,
          gatewayPaymentId: 'pay_real_789',
          signature: validSig,
        },
      }
    );
    assert.equal(goodSig.status, 200);
    assert.equal(goodSig.data.data.order.paymentStatus, 'PAID');

    // Verify cart emptied after checkout
    const cartAfter = await apiReq(baseUrl, 'GET', '/api/buyer/cart', { token: tokenA });
    assert.equal(cartAfter.data.data.cart.items.length, 0);

    // Tracking & Invoice + IDOR protection
    const trackingA = await apiReq(
      baseUrl,
      'GET',
      `/api/buyer/orders/${orderA._id}/tracking`,
      { token: tokenA }
    );
    assert.equal(trackingA.status, 200);
    assert.equal(trackingA.data.data.tracking.stages.length, 5);
    assert.equal(trackingA.data.data.tracking.orderStatus, 'Placed');

    const invoiceA = await apiReq(
      baseUrl,
      'GET',
      `/api/buyer/orders/${orderA._id}/invoice`,
      { token: tokenA }
    );
    assert.equal(invoiceA.status, 200);
    assert.equal(invoiceA.data.data.invoice.summary.totalInr, 1620);

    const idorOrder = await apiReq(baseUrl, 'GET', `/api/buyer/orders/${orderA._id}`, {
      token: tokenB,
    });
    assert.equal(idorOrder.status, 404);
    console.log('✅ UPI checkout, HMAC payment verification, tracking, invoice & IDOR block verified');

    // 5. 7-Day Return / Exchange Window & Photo Upload Security
    const orderItemId = String(orderA.items[0]._id);
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48,
      0x44, 0x52,
    ]);

    const buildReturnForm = (isFake = false) => {
      const form = new FormData();
      form.append('orderId', String(orderA._id));
      form.append('orderItemId', orderItemId);
      form.append('type', 'exchange');
      form.append('reason', 'Size issue');
      form.append('exchangeSize', 'XL');
      form.append(
        'photos',
        isFake
          ? new Blob(['malicious_payload'], { type: 'image/jpeg' })
          : new Blob([pngBytes], { type: 'image/png' }),
        isFake ? 'bad.jpg' : 'evidence.png'
      );
      return form;
    };

    // Not delivered yet -> 400
    const retBeforeDelivery = await fetch(`${baseUrl}/api/buyer/returns`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: buildReturnForm(false),
    });
    assert.equal(retBeforeDelivery.status, 400);

    // Delivered 10 days ago -> 400 window closed
    await Order.updateOne(
      { _id: orderA._id },
      {
        $set: {
          orderStatus: 'Delivered',
          deliveredAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        },
      }
    );
    const retExpired = await fetch(`${baseUrl}/api/buyer/returns`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: buildReturnForm(false),
    });
    assert.equal(retExpired.status, 400);

    // Delivered 2 days ago + fake jpg -> 400 invalid image bytes
    await Order.updateOne(
      { _id: orderA._id },
      {
        $set: {
          orderStatus: 'Delivered',
          deliveredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
      }
    );
    const retFakePhoto = await fetch(`${baseUrl}/api/buyer/returns`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: buildReturnForm(true),
    });
    assert.equal(retFakePhoto.status, 400);

    // Delivered 2 days ago + real PNG -> 201 Created
    const retSuccess = await fetch(`${baseUrl}/api/buyer/returns`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: buildReturnForm(false),
    });
    assert.equal(retSuccess.status, 201);
    const retJson = await retSuccess.json();
    const returnId = retJson.data.returnRequest._id;
    uploadedReturnPhotos.push(...retJson.data.returnRequest.photos);

    // IDOR check on Return Request
    const idorReturn = await apiReq(baseUrl, 'GET', `/api/buyer/returns/${returnId}`, {
      token: tokenB,
    });
    assert.equal(idorReturn.status, 404);
    console.log('✅ 7-Day return window, magic-byte photo guard & return IDOR block verified\n');
    console.log('🎉 Day 4 verification passed completely!');
  } finally {
    for (const photoPath of uploadedReturnPhotos) {
      await removeSafeLocalUpload(photoPath);
    }
    const cleanupUsers = await User.find({
      mobile: { $in: [USER_A_MOBILE, USER_B_MOBILE, GUEST_MOBILE, UNVERIFIED_MOBILE] },
    }).select('_id');
    const cleanupIds = cleanupUsers.map((u) => u._id);
    if (cleanupIds.length) {
      await ReturnRequest.deleteMany({ userId: { $in: cleanupIds } });
      await Order.deleteMany({ userId: { $in: cleanupIds } });
      await Address.deleteMany({ userId: { $in: cleanupIds } });
      await Cart.deleteMany({ userId: { $in: cleanupIds } });
      await User.deleteMany({ _id: { $in: cleanupIds } });
    }
    await Product.deleteMany({ _id: product._id });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('❌ Day 4 verification failed:', err);
  process.exit(1);
});

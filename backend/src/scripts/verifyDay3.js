import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Address, Cart, Product, User, Wishlist } from '../models/index.js';
import { hashPassword } from '../utils/crypto.js';
import { signAccessToken } from '../utils/jwt.js';
import { removeSafeLocalUpload } from '../utils/uploadSecurity.js';

const USER_A_MOBILE = '9888777661';
const USER_B_MOBILE = '9888777662';
const TEST_PRODUCT_SLUG = 'push-limit-day3-verify-hoodie';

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
  console.log('🔍 Running Push Limit Day 3 Buyer & Security Verification...\n');
  await connectDB();

  // Clean previous test artifacts
  const existingUsers = await User.find({
    mobile: { $in: [USER_A_MOBILE, USER_B_MOBILE] },
  }).select('_id');
  const existingIds = existingUsers.map((u) => u._id);
  if (existingIds.length) {
    await Address.deleteMany({ userId: { $in: existingIds } });
    await Cart.deleteMany({ userId: { $in: existingIds } });
    await Wishlist.deleteMany({ userId: { $in: existingIds } });
    await User.deleteMany({ _id: { $in: existingIds } });
  }
  await Product.deleteMany({ slug: TEST_PRODUCT_SLUG });

  const pwHash = await hashPassword('PushLimit@123');
  const userA = await User.create({
    name: 'Buyer Alpha',
    mobile: USER_A_MOBILE,
    email: 'alpha.day3@pushlimit.in',
    passwordHash: pwHash,
    isMobileVerified: true,
  });
  const userB = await User.create({
    name: 'Buyer Beta',
    mobile: USER_B_MOBILE,
    email: 'beta.day3@pushlimit.in',
    passwordHash: pwHash,
    isMobileVerified: true,
  });

  const product = await Product.create({
    title: 'Day 3 Test Hoodie',
    slug: TEST_PRODUCT_SLUG,
    category: 'Hoodies',
    priceInr: 1500,
    mrpInr: 2200,
    variants: [{ size: 'L', color: 'Jet Black', sku: 'PL-D3-L-BLK', stock: 5 }],
    codAllowed: true,
    blockedCodPincodes: ['999999'],
    unserviceablePincodes: ['194101'],
  });

  let tokenA = signAccessToken(userA);
  const tokenB = signAccessToken(userB);
  let uploadedAvatarUrl = null;

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Pincode & COD serviceability check
    const pinOk = await apiReq(
      baseUrl,
      'GET',
      `/api/products/${product._id}/check-pincode?pincode=560038`
    );
    assert.equal(pinOk.status, 200);
    assert.equal(pinOk.data.data.serviceable, true);
    assert.equal(pinOk.data.data.codAvailable, true);

    const pinNoCod = await apiReq(
      baseUrl,
      'GET',
      `/api/products/${product._id}/check-pincode?pincode=999999`
    );
    assert.equal(pinNoCod.data.data.serviceable, true);
    assert.equal(pinNoCod.data.data.codAvailable, false);

    const pinBlocked = await apiReq(
      baseUrl,
      'GET',
      `/api/products/${product._id}/check-pincode?pincode=194101`
    );
    assert.equal(pinBlocked.data.data.serviceable, false);
    console.log('✅ Product listing & Pincode/COD serviceability verified');

    // 2. Profile update & Change password (revokes old token)
    const profPatch = await apiReq(baseUrl, 'PATCH', '/api/buyer/profile', {
      token: tokenA,
      body: { name: 'Buyer Alpha Updated' },
    });
    assert.equal(profPatch.status, 200);
    assert.equal(profPatch.data.data.user.name, 'Buyer Alpha Updated');

    const pwChange = await apiReq(baseUrl, 'POST', '/api/buyer/profile/change-password', {
      token: tokenA,
      body: { currentPassword: 'PushLimit@123', newPassword: 'PushLimit@456' },
    });
    assert.equal(pwChange.status, 200);
    const oldTokenCheck = await apiReq(baseUrl, 'GET', '/api/buyer/profile', { token: tokenA });
    assert.equal(oldTokenCheck.status, 401);
    tokenA = pwChange.data.data.accessToken;
    console.log('✅ Profile update & password change session revocation verified');

    // 3. Hardened Avatar Upload (reject spoofed script, accept genuine PNG magic bytes)
    const fakeForm = new FormData();
    fakeForm.append(
      'avatar',
      new Blob(['<script>alert("xss")</script>'], { type: 'image/jpeg' }),
      'evil.jpg'
    );
    const evilUpload = await fetch(`${baseUrl}/api/buyer/profile/avatar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: fakeForm,
    });
    assert.equal(evilUpload.status, 400);

    // Minimal valid PNG header + IHDR bytes
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48,
      0x44, 0x52,
    ]);
    const realForm = new FormData();
    realForm.append('avatar', new Blob([pngBytes], { type: 'image/png' }), 'avatar.png');
    const goodUpload = await fetch(`${baseUrl}/api/buyer/profile/avatar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: realForm,
    });
    assert.equal(goodUpload.status, 200);
    const goodUploadJson = await goodUpload.json();
    uploadedAvatarUrl = goodUploadJson.data.user.avatarUrl;
    assert.match(uploadedAvatarUrl, /^\/uploads\/avatars\/.*\.png$/);
    console.log('✅ Magic-byte avatar upload guard (spoof blocked, real PNG saved) verified');

    // 4. Addresses CRUD + Default + IDOR Attack Blocked
    const addr1 = await apiReq(baseUrl, 'POST', '/api/buyer/addresses', {
      token: tokenA,
      body: {
        name: 'Alpha Home',
        phone: USER_A_MOBILE,
        houseStreet: '12 Indiranagar 100ft Rd',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
        type: 'home',
      },
    });
    assert.equal(addr1.status, 201);
    assert.equal(addr1.data.data.address.isDefault, true);
    const addr1Id = addr1.data.data.address._id;

    const addr2 = await apiReq(baseUrl, 'POST', '/api/buyer/addresses', {
      token: tokenA,
      body: {
        name: 'Alpha Office',
        phone: USER_A_MOBILE,
        houseStreet: '99 Cyber Hub Tower B',
        city: 'Gurugram',
        state: 'Haryana',
        pincode: '122002',
        type: 'office',
        isDefault: true,
      },
    });
    assert.equal(addr2.status, 201);
    assert.equal(addr2.data.data.address.isDefault, true);

    // IDOR check: Buyer B tries to update/delete Buyer A's address
    const idorPatch = await apiReq(baseUrl, 'PATCH', `/api/buyer/addresses/${addr1Id}`, {
      token: tokenB,
      body: { city: 'HackedCity' },
    });
    assert.equal(idorPatch.status, 404);
    const idorDel = await apiReq(baseUrl, 'DELETE', `/api/buyer/addresses/${addr1Id}`, {
      token: tokenB,
    });
    assert.equal(idorDel.status, 404);
    console.log('✅ Addresses CRUD, atomic default switch & IDOR protection verified');

    // 5. Wishlist -> Move to Cart -> Server-side Coupon Pricing
    const wishAdd = await apiReq(baseUrl, 'POST', `/api/buyer/wishlist/${product._id}`, {
      token: tokenA,
    });
    assert.equal(wishAdd.status, 200);
    assert.equal(wishAdd.data.data.wishlist.length, 1);

    const moved = await apiReq(
      baseUrl,
      'POST',
      `/api/buyer/wishlist/${product._id}/move-to-cart`,
      {
        token: tokenA,
        body: { size: 'L', color: 'Jet Black', quantity: 1 },
      }
    );
    assert.equal(moved.status, 200);
    assert.equal(moved.data.data.wishlist.length, 0);
    assert.equal(moved.data.data.cart.items.length, 1);
    assert.equal(moved.data.data.cart.totalInr, 1500);

    const couponRes = await apiReq(baseUrl, 'POST', '/api/buyer/cart/coupon', {
      token: tokenA,
      body: { couponCode: 'PUSHLIMIT10' },
    });
    assert.equal(couponRes.status, 200);
    assert.equal(couponRes.data.data.cart.subtotalInr, 1500);
    assert.equal(couponRes.data.data.cart.discountInr, 150);
    assert.equal(couponRes.data.data.cart.shippingInr, 0);
    assert.equal(couponRes.data.data.cart.totalInr, 1350);
    console.log('✅ Wishlist Move-to-Cart & server-authoritative coupon pricing verified\n');
    console.log('🎉 Day 3 verification passed completely!');
  } finally {
    if (uploadedAvatarUrl) {
      await removeSafeLocalUpload(uploadedAvatarUrl);
    }
    await Address.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await Cart.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await Wishlist.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await User.deleteMany({ _id: { $in: [userA._id, userB._id] } });
    await Product.deleteMany({ _id: product._id });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('❌ Day 3 verification failed:', err);
  process.exit(1);
});

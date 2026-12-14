import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Address, Cart, SupportTicket, User, Wishlist } from '../models/index.js';
import { hashPassword } from '../utils/crypto.js';
import { signAccessToken } from '../utils/jwt.js';

const TEST_MOBILE = '9333222111';
const TEST_EMAIL = 'day10.delete@pushlimit.in';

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
  console.log('🔍 Running Push Limit Day 10 Help/Support & Delete Account Verification...\n');
  await connectDB();

  await User.deleteMany({ $or: [{ mobile: TEST_MOBILE }, { email: TEST_EMAIL }] });

  const pwHash = await hashPassword('PushLimit@123');
  const user = await User.create({
    name: 'Day10 Buyer',
    mobile: TEST_MOBILE,
    email: TEST_EMAIL,
    passwordHash: pwHash,
    isMobileVerified: true,
  });

  await Address.create({
    userId: user._id,
    name: 'Day10 Buyer',
    phone: TEST_MOBILE,
    houseStreet: '12 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
  });

  const token = signAccessToken(user);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Support Ticket creation + invalid foreign orderNumber block
    const badOrderTicket = await apiReq(baseUrl, 'POST', '/api/buyer/support', {
      token,
      body: {
        category: 'Order Issue',
        orderNumber: 'PL-99999999-NOPE',
        subject: 'Checking foreign order',
        message: 'Trying to reference an order that does not belong to me.',
      },
    });
    assert.equal(badOrderTicket.status, 404);

    const goodTicket = await apiReq(baseUrl, 'POST', '/api/buyer/support', {
      token,
      body: {
        category: 'Size & Product',
        subject: 'Size guide question',
        message: 'Does the 420 GSM hoodie run oversized or true to size?',
      },
    });
    assert.equal(goodTicket.status, 201);

    const listTickets = await apiReq(baseUrl, 'GET', '/api/buyer/support', { token });
    assert.equal(listTickets.status, 200);
    assert.equal(listTickets.data.data.tickets.length, 1);
    console.log('✅ Support ticket creation, listing & order ownership guard verified');

    // 2. Delete Account guards & full session/data purge
    const badConfirm = await apiReq(baseUrl, 'DELETE', '/api/buyer/account', {
      token,
      body: { confirmText: 'NOPE', currentPassword: 'PushLimit@123' },
    });
    assert.equal(badConfirm.status, 400);

    const badPass = await apiReq(baseUrl, 'DELETE', '/api/buyer/account', {
      token,
      body: { confirmText: 'DELETE', currentPassword: 'WrongPassword' },
    });
    assert.equal(badPass.status, 401);

    const delOk = await apiReq(baseUrl, 'DELETE', '/api/buyer/account', {
      token,
      body: { confirmText: 'DELETE', currentPassword: 'PushLimit@123' },
    });
    assert.equal(delOk.status, 200);

    // Token and login must both fail immediately after deletion
    const profileAfter = await apiReq(baseUrl, 'GET', '/api/buyer/profile', { token });
    assert.equal(profileAfter.status, 401);

    const loginAfter = await apiReq(baseUrl, 'POST', '/api/auth/login', {
      body: { identifier: TEST_EMAIL, password: 'PushLimit@123' },
    });
    assert.equal(loginAfter.status, 401);

    const remainingAddr = await Address.countDocuments({ userId: user._id });
    assert.equal(remainingAddr, 0);
    console.log('✅ Secure account deletion, address cleanup & session revocation verified\n');
    console.log('🎉 Day 10 verification passed completely!');
  } finally {
    await SupportTicket.deleteMany({ userId: user._id });
    await Address.deleteMany({ userId: user._id });
    await Cart.deleteMany({ userId: user._id });
    await Wishlist.deleteMany({ userId: user._id });
    await User.deleteMany({ _id: user._id });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('❌ Day 10 verification failed:', err);
  process.exit(1);
});

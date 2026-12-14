import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Otp, User } from '../models/index.js';

const TEST_MOBILE = '9999888877';
const TEST_EMAIL = 'day2.verify@pushlimit.in';

async function postJson(baseUrl, path, body, headers = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

async function run() {
  console.log('🔍 Running Push Limit Day 2 Live Auth & Security Verification...\n');
  await connectDB();

  // Clean any leftover test data first
  await User.deleteMany({ $or: [{ mobile: TEST_MOBILE }, { email: TEST_EMAIL }] });
  await Otp.deleteMany({ mobile: TEST_MOBILE });

  const app = createApp();
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Send Signup OTP + check 30s resend cooldown
    const send1 = await postJson(baseUrl, '/api/auth/otp/send', {
      mobile: TEST_MOBILE,
      purpose: 'signup',
    });
    assert.equal(send1.status, 200);
    assert.equal(send1.data.data.resendCooldownSeconds, 30);
    assert.match(send1.data.data.devOtp, /^\d{6}$/);

    const sendCooldown = await postJson(baseUrl, '/api/auth/otp/send', {
      mobile: TEST_MOBILE,
      purpose: 'signup',
    });
    assert.equal(sendCooldown.status, 429);
    console.log('✅ OTP Send + 30s server-side resend cooldown verified');

    // 2. Test 3 wrong OTP attempts lock & delete OTP
    for (let i = 1; i <= 3; i += 1) {
      const wrong = await postJson(baseUrl, '/api/auth/otp/verify', {
        mobile: TEST_MOBILE,
        purpose: 'signup',
        otp: '000000',
        name: 'Test Buyer',
      });
      assert.equal(wrong.status, i === 3 ? 429 : 400);
    }
    const deletedOtp = await Otp.findOne({ mobile: TEST_MOBILE, purpose: 'signup' });
    assert.equal(deletedOtp, null);
    console.log('✅ OTP 3-attempt brute-force lockout & purge verified');

    // 3. Fresh OTP send -> Signup with minimal fields + password -> HttpOnly cookie
    const send2 = await postJson(baseUrl, '/api/auth/otp/send', {
      mobile: TEST_MOBILE,
      purpose: 'signup',
    });
    assert.equal(send2.status, 200);

    const signup = await postJson(baseUrl, '/api/auth/otp/verify', {
      mobile: TEST_MOBILE,
      purpose: 'signup',
      otp: send2.data.data.devOtp,
      name: 'Rohan Verma',
      email: TEST_EMAIL,
      password: 'PushLimit@123',
    });
    assert.equal(signup.status, 201);
    const accessToken1 = signup.data.data.accessToken;
    assert.ok(accessToken1);
    assert.equal(signup.data.data.user.isMobileVerified, true);
    assert.equal('passwordHash' in signup.data.data.user, false);

    const setCookieHeader = signup.headers.get('set-cookie') || '';
    assert.match(setCookieHeader, /pl_refresh_token=/);
    assert.match(setCookieHeader, /HttpOnly/i);
    assert.match(setCookieHeader, /SameSite=Strict/i);
    console.log('✅ Minimal Signup + HttpOnly SameSite=Strict refresh cookie verified');

    // 4. Protected /api/auth/me check
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken1}` },
    });
    assert.equal(meRes.status, 200);
    const meJson = await meRes.json();
    assert.equal(meJson.data.user.mobile, TEST_MOBILE);
    console.log('✅ Protected /api/auth/me route verified');

    // 5. Guest Checkout OTP verification
    const sendGuest = await postJson(baseUrl, '/api/auth/otp/send', {
      mobile: TEST_MOBILE,
      purpose: 'guest_checkout',
    });
    assert.equal(sendGuest.status, 200);
    const verifyGuest = await postJson(baseUrl, '/api/auth/otp/verify', {
      mobile: TEST_MOBILE,
      purpose: 'guest_checkout',
      otp: sendGuest.data.data.devOtp,
    });
    assert.equal(verifyGuest.status, 200);
    assert.ok(verifyGuest.data.data.guestOtpToken);
    console.log('✅ Guest checkout OTP proof token verified');

    // 6. Forgot Password Reset -> must revoke old accessToken1
    const sendReset = await postJson(baseUrl, '/api/auth/otp/send', {
      mobile: TEST_MOBILE,
      purpose: 'password_reset',
    });
    assert.equal(sendReset.status, 200);
    const verifyReset = await postJson(baseUrl, '/api/auth/otp/verify', {
      mobile: TEST_MOBILE,
      purpose: 'password_reset',
      otp: sendReset.data.data.devOtp,
    });
    assert.equal(verifyReset.status, 200);
    const resetRes = await postJson(baseUrl, '/api/auth/forgot-password/reset', {
      resetToken: verifyReset.data.data.resetToken,
      newPassword: 'NewPushLimit@999',
    });
    assert.equal(resetRes.status, 200);

    const oldTokenCheck = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken1}` },
    });
    assert.equal(oldTokenCheck.status, 401);
    console.log('✅ Forgot password reset + old session revocation verified');

    // 7. Password Login -> Refresh Rotation -> Logout Token Revocation
    const loginRes = await postJson(baseUrl, '/api/auth/login', {
      identifier: TEST_EMAIL,
      password: 'NewPushLimit@999',
    });
    assert.equal(loginRes.status, 200);
    const refreshCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];

    const refreshRes = await postJson(
      baseUrl,
      '/api/auth/refresh',
      {},
      { Cookie: refreshCookie }
    );
    assert.equal(refreshRes.status, 200);
    const accessToken2 = refreshRes.data.data.accessToken;
    assert.ok(accessToken2);

    const logoutRes = await postJson(
      baseUrl,
      '/api/auth/logout',
      {},
      { Authorization: `Bearer ${accessToken2}` }
    );
    assert.equal(logoutRes.status, 200);

    const afterLogoutMe = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken2}` },
    });
    assert.equal(afterLogoutMe.status, 401);
    console.log('✅ Password login, refresh cookie rotation, and logout revocation verified\n');
    console.log('🎉 Day 2 verification passed completely!');
  } finally {
    await User.deleteMany({ $or: [{ mobile: TEST_MOBILE }, { email: TEST_EMAIL }] });
    await Otp.deleteMany({ mobile: TEST_MOBILE });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('❌ Day 2 verification failed:', err);
  process.exit(1);
});

# Push Limit — Complete E-Commerce Buyer Platform (Phase 1 + Phase 2)

Full-stack buyer storefront, hardened authentication, checkout, and full 8-section Buyer Dashboard built with **MongoDB Atlas + Node.js/Express + React/Vite/Tailwind CSS**.

## Project Structure

- `backend/` — Express API, 10 Mongoose schemas, OTP/JWT security, COD/7-day return guards, Razorpay/MSG91 provider hooks, loyalty & reviews
- `frontend/` — React + Vite + Tailwind storefront, Auth/OTP modal, Cart/Checkout with test gateway, and complete Buyer Dashboard

## Running Locally

### 1. Backend (`http://localhost:5001`)
```bash
cd backend
cp .env.example .env   # Configure MONGODB_URI and secrets (optional: Razorpay, MSG91, Google OAuth)
npm install
npm run seed:products  # Seed 4 Push Limit products into MongoDB Atlas
npm run dev
```

### 2. Frontend (`http://localhost:3000`)
```bash
cd frontend
npm install
npm run dev
```

## Buyer Account Capabilities (Days 1–10)

- **Signup & Auth:** Minimal OTP signup (`name`, `mobile`, optional `email`), 30s OTP cooldown + 3-attempt lock, email/mobile + `bcrypt` password login, Forgot Password OTP reset, Google OAuth hook, and Guest Checkout OTP verification.
- **Buyer Dashboard (All 8 Sections):**
  1. **My Profile:** Photo upload (magic-byte verified), edit profile, change password, Logout & Delete Account.
  2. **My Orders & Tracking:** Order list, 5-stage tracking (`Placed` → `Delivered`), printable GST invoice, cancel before shipping.
  3. **Addresses:** Multi-address CRUD + default address switching.
  4. **Wishlist:** Saved items + 1-click Move to Bag.
  5. **Returns / Exchange:** 7-day post-delivery window + 1–4 verified product photos upload.
  6. **Coupons & Loyalty Rewards:** Automatic loyalty points accrual (`10 pts / ₹100`) + tiers + coupon copy (`PUSHLIMIT10`, `FIRST150`).
  7. **My Reviews:** Verified-purchaser-only 1–5 star product reviews displayed on Storefront.
  8. **Notifications & Help/Support:** Order/payment alerts, WhatsApp support, and support ticket tracking.

## Verification Suite

```bash
cd backend
npm run verify:day1   # Env, crypto, sanitizer, Mongoose schemas
npm run verify:day2   # Live Atlas OTP, signup, login, reset, cookie rotation, logout
npm run verify:day3   # Products, pincode/COD, profile, avatar upload, addresses IDOR, cart/wishlist
npm run verify:day4   # Guest/buyer checkout, COD guards, payment HMAC, tracking, invoice, 7-day returns
npm run verify:day7   # Full security audit & end-to-end buyer lifecycle
npm run verify:day8   # Payment gateway, HMAC webhook, SMS/WhatsApp & notifications
npm run verify:day9   # Loyalty rewards, verified reviews & notification reads
npm run verify:day10  # Support tickets, account deletion & session revocation
```

```bash
cd frontend
npm run build
```

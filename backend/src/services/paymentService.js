import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function isRazorpayLive() {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

function getPaymentSecret() {
  return env.RAZORPAY_KEY_SECRET || env.PAYMENT_GATEWAY_SECRET || env.JWT_ACCESS_SECRET;
}

function getWebhookSecret() {
  return env.RAZORPAY_WEBHOOK_SECRET || env.PAYMENT_GATEWAY_SECRET || env.JWT_ACCESS_SECRET;
}

/**
 * Creates a Razorpay order when live keys are configured, or a hardened dev gateway order.
 */
export async function createGatewayOrder({ amountInr, receipt }) {
  const amountPaise = Math.round(amountInr * 100);

  if (isRazorpayLive()) {
    const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
      }),
    });

    if (!res.ok) {
      throw new Error('Failed to initialize Razorpay payment order');
    }

    const rzpOrder = await res.json();
    return {
      provider: 'razorpay',
      gatewayOrderId: rzpOrder.id,
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: env.RAZORPAY_KEY_ID,
    };
  }

  return {
    provider: 'pushlimit_dev_gateway',
    gatewayOrderId: `pl_pg_${crypto.randomBytes(8).toString('hex')}`,
    amountPaise,
    currency: 'INR',
    keyId: null,
  };
}

export function signGatewayPayload(gatewayOrderId, gatewayPaymentId) {
  return crypto
    .createHmac('sha256', getPaymentSecret())
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest('hex');
}

export function verifyGatewaySignature({ gatewayOrderId, gatewayPaymentId, signature }) {
  const expected = signGatewayPayload(gatewayOrderId, gatewayPaymentId);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signature || '', 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signWebhookPayload(rawPayloadString) {
  return crypto
    .createHmac('sha256', getWebhookSecret())
    .update(rawPayloadString)
    .digest('hex');
}

export function verifyWebhookSignature(rawPayloadString, signatureHeader) {
  const expected = signWebhookPayload(rawPayloadString);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signatureHeader || '', 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

import { env } from '../config/env.js';
import { Notification } from '../models/index.js';

function maskMobile(mobile) {
  if (!mobile || mobile.length < 4) return '******';
  return `******${mobile.slice(-4)}`;
}

/**
 * Dispatches 6-digit OTP via configured SMS provider (MSG91 in prod, safe dev hook locally).
 */
export async function sendOtpSms({ mobile, otp, purpose }) {
  if (env.SMS_PROVIDER === 'msg91') {
    if (!env.MSG91_AUTH_KEY || !env.MSG91_OTP_TEMPLATE_ID) {
      throw new Error('MSG91_AUTH_KEY and MSG91_OTP_TEMPLATE_ID must be configured');
    }

    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: env.MSG91_AUTH_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: env.MSG91_OTP_TEMPLATE_ID,
        mobile: `91${mobile}`,
        otp,
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || data?.type === 'error') {
      throw new Error(data?.message || 'MSG91 failed to deliver OTP SMS');
    }
    return { provider: 'msg91', status: 'sent' };
  }

  if (env.NODE_ENV === 'development') {
    console.log(`📲 [SMS DEV] OTP for ${maskMobile(mobile)} (${purpose}) generated`);
  }

  return { provider: 'dev', status: 'queued' };
}

/**
 * Records an in-app buyer notification and queues SMS/WhatsApp/Email order updates.
 */
export async function dispatchBuyerNotification({
  userId,
  mobile,
  email,
  type,
  title,
  message,
  orderNumber,
}) {
  let smsStatus = mobile ? 'queued' : 'skipped';

  if (
    mobile &&
    env.SMS_PROVIDER === 'msg91' &&
    env.MSG91_AUTH_KEY &&
    env.MSG91_ORDER_TEMPLATE_ID &&
    orderNumber
  ) {
    try {
      const res = await fetch('https://control.msg91.com/api/v5/flow', {
        method: 'POST',
        headers: {
          authkey: env.MSG91_AUTH_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: env.MSG91_ORDER_TEMPLATE_ID,
          short_url: '0',
          recipients: [
            {
              mobiles: `91${mobile}`,
              order_number: orderNumber,
              summary: title,
            },
          ],
        }),
      });
      const data = await res.json().catch(() => null);
      smsStatus = res.ok && data?.type !== 'error' ? 'sent' : 'failed';
    } catch {
      smsStatus = 'failed';
    }
  }

  const channels = {
    sms: smsStatus,
    whatsapp: mobile ? 'queued' : 'skipped',
    email: email ? 'queued' : 'skipped',
  };

  await Notification.create({
    userId,
    type,
    title,
    message,
    channels,
    ...(orderNumber ? { metadata: { orderNumber } } : {}),
  });

  return channels;
}

export async function listUserNotifications(userId) {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ userId, isRead: false }),
  ]);
  return { notifications, unreadCount };
}

export async function markNotificationRead(userId, notificationId) {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true } },
    { new: true }
  ).lean();
  return updated;
}

export async function markAllNotificationsRead(userId) {
  await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
  return { unreadCount: 0 };
}

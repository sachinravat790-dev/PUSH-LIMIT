import { env } from '../config/env.js';
import { Order, Product, ReturnRequest, SupportTicket } from '../models/index.js';
import { getAvailableCoupons } from '../utils/pricing.js';

const ORDER_NUMBER_REGEX = /PL-\d{8}-[A-Z0-9]{4,10}/i;
const PINCODE_REGEX = /\b([1-9]\d{5})\b/;
const MS_IN_DAY = 24 * 60 * 60 * 1000;

function matchAny(text, keywords) {
  return keywords.some((kw) => text.includes(kw));
}

async function getScopedBuyerContext(user) {
  if (!user) return null;

  const [orders, returns, tickets] = await Promise.all([
    Order.find({ userId: user._id }).sort({ createdAt: -1 }).limit(5).lean(),
    ReturnRequest.find({ userId: user._id }).sort({ createdAt: -1 }).limit(5).lean(),
    SupportTicket.find({ userId: user._id }).sort({ createdAt: -1 }).limit(3).lean(),
  ]);

  return {
    name: user.name,
    loyaltyPoints: user.loyaltyPoints ?? 50,
    orders,
    returns,
    tickets,
  };
}

function findTargetOrder(orders, message) {
  if (!orders || orders.length === 0) return null;
  const match = message.match(ORDER_NUMBER_REGEX);
  if (match) {
    const found = orders.find(
      (o) => o.orderNumber.toUpperCase() === match[0].toUpperCase()
    );
    if (found) return found;
  }
  return orders[0];
}

function computeReturnDaysLeft(order) {
  if (!order || order.orderStatus !== 'Delivered' || !order.deliveredAt) {
    return 0;
  }
  const deadline = new Date(order.deliveredAt).getTime() + env.RETURN_WINDOW_DAYS * MS_IN_DAY;
  return Math.max(0, Math.ceil((deadline - Date.now()) / MS_IN_DAY));
}

async function handlePincodeIntent(pincode) {
  const sampleProduct = await Product.findOne({ isActive: true }).lean();
  if (!sampleProduct) {
    return {
      reply: `Pincode ${pincode} check ke liye abhi products available nahi hain. ₹5,000 tak ke orders par serviceable pincodes mein COD available hai.`,
      actions: [],
      quickReplies: ['Track my latest order', 'Coupons & offers', 'Talk to support'],
    };
  }

  if (sampleProduct.unserviceablePincodes?.includes(pincode)) {
    return {
      reply: `Sorry! Abhi pincode **${pincode}** par delivery available nahi hai. Kisi aur nearby pincode se check karein.`,
      actions: [],
      quickReplies: ['Check another pincode', 'Talk to support'],
    };
  }

  const codAvailable =
    sampleProduct.codAllowed && !(sampleProduct.blockedCodPincodes || []).includes(pincode);
  const isMetro = /^(110|400|560|500|600|700)/.test(pincode);

  return {
    reply: `Pincode **${pincode}** serviceable hai! Estimated delivery: **${
      isMetro ? '2–3 business days' : '4–6 business days'
    }**. ${
      codAvailable
        ? 'Cash on Delivery (COD up to ₹5,000) bhi available hai.'
        : 'Is pincode par sirf Prepaid (UPI/Card/NetBanking) available hai.'
    }`,
    actions: [],
    quickReplies: ['Coupons & offers', 'Return policy', 'Track my latest order'],
  };
}

async function generateOptionalGeminiReply(userMessage, buyerCtx, baseReply) {
  if (!env.GEMINI_API_KEY) return null;

  try {
    const contextSummary = buyerCtx
      ? `Buyer: ${buyerCtx.name}, Loyalty Points: ${buyerCtx.loyaltyPoints}, Recent Orders: ${buyerCtx.orders
          .map((o) => `${o.orderNumber} (${o.orderStatus}, Rs.${o.totalInr}, ${o.paymentMethod}/${o.paymentStatus})`)
          .join('; ') || 'None'}`
      : 'Guest visitor (not logged in)';

    const prompt = `You are the official Push Limit Customer Support AI Assistant (like Flipkart Help).
Reply concisely in friendly Hinglish/English (max 3 short sentences). Never invent fake orders or policies.
Push Limit Policies: Free shipping >= Rs.999 (else Rs.79); COD up to Rs.5,000 on verified mobile & serviceable pincodes; 7-day return/exchange after delivery with 1-4 photos; Coupons: PUSHLIMIT10 (10% off >=999, max 500), FIRST150 (Rs.150 off >=1299).
Live Account Context: ${contextSummary}
Draft Grounded Facts: ${baseReply}
Customer Message: ${userMessage}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        env.GEMINI_API_KEY
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  }
}

/**
 * Resolves customer support intents using strictly buyer-scoped MongoDB Atlas records.
 */
export async function processAssistantChat({ user, message }) {
  const cleanMsg = message.trim();
  const lower = cleanMsg.toLowerCase();
  const buyerCtx = await getScopedBuyerContext(user);
  const targetOrder = findTargetOrder(buyerCtx?.orders, cleanMsg);

  let result = null;

  // 1. Pincode check directly inside chat
  const pinMatch = cleanMsg.match(PINCODE_REGEX);
  if (pinMatch && matchAny(lower, ['pin', 'pincode', 'deliver', 'cod', 'check', 'available']) || (pinMatch && cleanMsg.length <= 12)) {
    result = await handlePincodeIntent(pinMatch[1]);
  }
  // 2. Human / Escalation / Support Ticket
  else if (
    matchAny(lower, ['human', 'agent', 'support', 'ticket', 'call', 'whatsapp', 'helpdesk', 'complaint', 'escalate'])
  ) {
    result = {
      reply:
        'Aap seedha hamare Support Team se WhatsApp (+91 98765 43210) par baat kar sakte hain ya 1 click mein Support Ticket raise kar sakte hain.',
      actions: user
        ? [
            { type: 'ESCALATE_TICKET', label: 'Raise Support Ticket Now' },
            { type: 'OPEN_DASHBOARD', tab: 'help', label: 'Open Help & Support' },
          ]
        : [{ type: 'OPEN_AUTH', label: 'Login for Order Support' }],
      quickReplies: ['Track my latest order', 'Return / Exchange help'],
    };
  }
  // 3. Cancel Order
  else if (matchAny(lower, ['cancel', 'rokna', 'band kar'])) {
    if (!user) {
      result = {
        reply: 'Order cancel karne ke liye pehle apne Push Limit account mein login karein.',
        actions: [{ type: 'OPEN_AUTH', label: 'Login to Cancel Order' }],
        quickReplies: ['Return policy', 'COD rules'],
      };
    } else if (!targetOrder) {
      result = {
        reply: 'Aapke account mein abhi koi order nahi mila jise cancel kiya ja sake.',
        actions: [],
        quickReplies: ['Coupons & offers', 'Browse products'],
      };
    } else if (['Placed', 'Packed'].includes(targetOrder.orderStatus)) {
      result = {
        reply: `Order **${targetOrder.orderNumber}** abhi **${targetOrder.orderStatus}** stage mein hai aur instant cancel ho sakta hai. Niche button se confirm karein:`,
        actions: [
          {
            type: 'CANCEL_ORDER',
            orderId: String(targetOrder._id),
            orderNumber: targetOrder.orderNumber,
            label: `Cancel ${targetOrder.orderNumber}`,
          },
          { type: 'OPEN_DASHBOARD', tab: 'orders', label: 'View My Orders' },
        ],
        quickReplies: ['Refund policy', 'Talk to support'],
      };
    } else {
      result = {
        reply: `Order **${targetOrder.orderNumber}** abhi **${targetOrder.orderStatus}** hai, isliye ship hone ke baad cancel nahi ho sakta. Delivery ke baad aap 7 din ke andar Return request daal sakte hain.`,
        actions: [{ type: 'OPEN_DASHBOARD', tab: 'orders', label: 'Track Order' }],
        quickReplies: ['Return / Exchange help', 'Talk to support'],
      };
    }
  }
  // 4. Return / Exchange
  else if (
    matchAny(lower, ['return', 'exchange', 'replace', 'size', 'damaged', 'wrong', 'defective', 'wapas'])
  ) {
    if (user && targetOrder) {
      const daysLeft = computeReturnDaysLeft(targetOrder);
      if (targetOrder.orderStatus === 'Delivered' && daysLeft > 0) {
        result = {
          reply: `Badhiya! Order **${targetOrder.orderNumber}** return/exchange ke liye eligible hai (**${daysLeft} din bache hain**). Returns tab mein jaakar 1–4 product photos upload karein.`,
          actions: [{ type: 'OPEN_DASHBOARD', tab: 'returns', label: 'Request Return / Exchange' }],
          quickReplies: ['Refund timeline', 'Talk to support'],
        };
      } else if (targetOrder.orderStatus !== 'Delivered') {
        result = {
          reply: `Order **${targetOrder.orderNumber}** abhi **${targetOrder.orderStatus}** stage par hai. Return/Exchange option order **Delivered** hone ke baad 7 din tak active hota hai.`,
          actions: [{ type: 'OPEN_DASHBOARD', tab: 'orders', label: 'Track Order' }],
          quickReplies: ['Cancel order', 'Talk to support'],
        };
      } else {
        result = {
          reply: `Order **${targetOrder.orderNumber}** ki 7-day return window close ho chuki hai. Kisi special issue ke liye Support Ticket raise karein.`,
          actions: [{ type: 'ESCALATE_TICKET', label: 'Raise Support Ticket' }],
          quickReplies: ['Talk to support'],
        };
      }
    } else {
      result = {
        reply:
          'Push Limit par delivery ke **7 din ke andar** Return (Refund) ya Exchange (Size/Color) milta hai. Bas Returns tab mein order select karke 1–4 product photos upload karni hoti hain.',
        actions: user
          ? [{ type: 'OPEN_DASHBOARD', tab: 'returns', label: 'Open Returns' }]
          : [{ type: 'OPEN_AUTH', label: 'Login to Request Return' }],
        quickReplies: ['Track my latest order', 'Refund timeline'],
      };
    }
  }
  // 5. Payment & Refund
  else if (matchAny(lower, ['refund', 'payment', 'upi', 'card', 'paid', 'pending', 'paisa', 'money'])) {
    if (user && targetOrder) {
      result = {
        reply: `Aapke order **${targetOrder.orderNumber}** (₹${targetOrder.totalInr}) ka payment mode **${targetOrder.paymentMethod}** aur status **${targetOrder.paymentStatus}** hai. Cancelled/returned prepaid orders ka refund 3–5 business days mein source account mein aata hai.`,
        actions: [{ type: 'OPEN_DASHBOARD', tab: 'orders', label: 'View Order & Invoice' }],
        quickReplies: ['Track my latest order', 'Talk to support'],
      };
    } else {
      result = {
        reply:
          'Hum UPI, Credit/Debit Card, Net Banking aur verified COD (up to ₹5,000) accept karte hain. Prepaid order cancel ya return approve hone par 3–5 business days mein refund mil jaata hai.',
        actions: [],
        quickReplies: ['COD rules', 'Coupons & offers'],
      };
    }
  }
  // 6. Track Order
  else if (matchAny(lower, ['track', 'order', 'kahan', 'kab', 'status', 'delivery', 'ship', 'pl-'])) {
    if (!user) {
      result = {
        reply: 'Apna live order status aur tracking dekhne ke liye apne Push Limit account mein login karein.',
        actions: [{ type: 'OPEN_AUTH', label: 'Login to Track Order' }],
        quickReplies: ['Check pincode 560038', 'Return policy', 'Coupons & offers'],
      };
    } else if (!targetOrder) {
      result = {
        reply: `Hi ${buyerCtx.name}! Aapke account mein abhi koi order nahi hai. Storefront se koi bhi Push Limit gear order karein — ₹999+ par shipping FREE hai!`,
        actions: [],
        quickReplies: ['Coupons & offers', 'Check pincode 560038'],
      };
    } else {
      const latestEvent =
        targetOrder.trackingHistory?.[targetOrder.trackingHistory.length - 1];
      result = {
        reply: `Order **${targetOrder.orderNumber}** (₹${targetOrder.totalInr}) abhi **${targetOrder.orderStatus}** stage par hai.${
          latestEvent?.note ? ` Update: "${latestEvent.note}".` : ''
        }`,
        actions: [
          { type: 'OPEN_DASHBOARD', tab: 'orders', label: 'Open Live 5-Stage Tracking' },
          ...( ['Placed', 'Packed'].includes(targetOrder.orderStatus)
            ? [
                {
                  type: 'CANCEL_ORDER',
                  orderId: String(targetOrder._id),
                  orderNumber: targetOrder.orderNumber,
                  label: 'Cancel Order',
                },
              ]
            : [] ),
        ],
        quickReplies: ['Return / Exchange help', 'Payment / Refund status'],
      };
    }
  }
  // 7. Coupons & Loyalty Rewards
  else if (matchAny(lower, ['coupon', 'discount', 'offer', 'loyalty', 'points', 'promo', 'code'])) {
    const coupons = getAvailableCoupons()
      .map((c) => `**${c.code}** (${c.description})`)
      .join(' | ');
    const ptsText = buyerCtx
      ? ` Aapke paas abhi **${buyerCtx.loyaltyPoints} Loyalty Points** hain.`
      : '';
    result = {
      reply: `Active Push Limit Coupons: ${coupons}.${ptsText} ₹999+ orders par shipping bhi FREE hai!`,
      actions: user
        ? [{ type: 'OPEN_DASHBOARD', tab: 'rewards', label: 'View My Rewards' }]
        : [],
      quickReplies: ['Track my latest order', 'COD rules'],
    };
  }
  // 8. Default Helpful Overview
  else {
    const greeting = buyerCtx ? `Hi ${buyerCtx.name}! ` : 'Hi! ';
    result = {
      reply: `${greeting}Main Push Limit AI Assistant hoon. Main aapki Order Tracking, Cancel/Return, Pincode & COD check, Refunds, aur Coupons mein turant help kar sakta hoon. Neeche se koi option chunein ya apna sawal likhein:`,
      actions: [],
      quickReplies: [
        'Track my latest order',
        'Return / Exchange help',
        'Check pincode 560038',
        'Coupons & offers',
        'Talk to support',
      ],
    };
  }

  const aiEnhanced = await generateOptionalGeminiReply(cleanMsg, buyerCtx, result.reply);
  if (aiEnhanced) {
    result.reply = aiEnhanced;
    result.poweredBy = 'gemini';
  } else {
    result.poweredBy = 'pushlimit-assistant';
  }

  return result;
}

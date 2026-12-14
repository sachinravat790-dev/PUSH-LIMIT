import { AppError } from '../middlewares/errorHandler.js';
import { Order, SupportTicket } from '../models/index.js';

export async function listBuyerSupportTickets(userId) {
  return SupportTicket.find({ userId }).sort({ createdAt: -1 }).limit(20).lean();
}

export async function createBuyerSupportTicket(userId, payload) {
  if (payload.orderNumber) {
    const ownsOrder = await Order.findOne({
      userId,
      orderNumber: payload.orderNumber.trim(),
    }).select('_id');
    if (!ownsOrder) {
      throw new AppError(404, 'Referenced order number not found in your account', 'ORDER_NOT_FOUND');
    }
  }

  const ticket = await SupportTicket.create({
    userId,
    ...(payload.orderNumber ? { orderNumber: payload.orderNumber.trim() } : {}),
    category: payload.category,
    subject: payload.subject.trim(),
    message: payload.message.trim(),
    status: 'Open',
  });

  return ticket.toObject();
}

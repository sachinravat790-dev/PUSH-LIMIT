import { z } from 'zod';
import { processAssistantChat } from '../services/assistantService.js';
import { createBuyerSupportTicket } from '../services/supportService.js';

export const assistantChatSchema = z.object({
  message: z.string().trim().min(1, 'Please type a message').max(500),
});

export const assistantEscalateSchema = z.object({
  summary: z.string().trim().min(5).max(500),
  orderNumber: z.string().trim().max(40).optional(),
});

export async function handleAssistantChat(req, res, next) {
  try {
    const result = await processAssistantChat({
      user: req.user || null,
      message: req.body.message,
    });
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

export async function handleAssistantEscalate(req, res, next) {
  try {
    const ticket = await createBuyerSupportTicket(req.user._id, {
      category: 'Order Issue',
      ...(req.body.orderNumber ? { orderNumber: req.body.orderNumber } : {}),
      subject: 'AI Assistant Escalation',
      message: req.body.summary,
    });
    return res.status(201).json({
      success: true,
      message: 'Escalated to Push Limit Support Team',
      data: { ticket },
    });
  } catch (err) {
    return next(err);
  }
}

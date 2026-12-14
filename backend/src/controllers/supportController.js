import {
  createBuyerSupportTicket,
  listBuyerSupportTickets,
} from '../services/supportService.js';

export async function handleListSupportTickets(req, res, next) {
  try {
    const tickets = await listBuyerSupportTickets(req.user._id);
    return res.status(200).json({ success: true, data: { tickets } });
  } catch (err) {
    return next(err);
  }
}

export async function handleCreateSupportTicket(req, res, next) {
  try {
    const ticket = await createBuyerSupportTicket(req.user._id, req.body);
    return res.status(201).json({
      success: true,
      message: 'Support ticket submitted. Our team will respond shortly.',
      data: { ticket },
    });
  } catch (err) {
    return next(err);
  }
}

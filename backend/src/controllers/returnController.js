import {
  createReturnRequest,
  getBuyerReturnById,
  listBuyerReturns,
} from '../services/returnService.js';

export async function handleCreateReturn(req, res, next) {
  try {
    const returnRequest = await createReturnRequest(req.user._id, req.body, req.files);
    return res.status(201).json({
      success: true,
      message: 'Return/Exchange request submitted successfully',
      data: { returnRequest },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleListReturns(req, res, next) {
  try {
    const returns = await listBuyerReturns(req.user._id);
    return res.status(200).json({ success: true, data: { returns } });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetReturn(req, res, next) {
  try {
    const returnRequest = await getBuyerReturnById(req.user._id, req.params.returnId);
    return res.status(200).json({ success: true, data: { returnRequest } });
  } catch (err) {
    return next(err);
  }
}

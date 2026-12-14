import { getBuyerRewards } from '../services/rewardService.js';

export async function handleGetRewards(req, res, next) {
  try {
    const rewards = await getBuyerRewards(req.user._id);
    return res.status(200).json({ success: true, data: { rewards } });
  } catch (err) {
    return next(err);
  }
}

import { AppError } from '../middlewares/errorHandler.js';
import { User } from '../models/index.js';
import { getAvailableCoupons } from '../utils/pricing.js';

function computeTier(points) {
  if (points >= 1000) return { tier: 'Platinum', nextTier: null, pointsToNext: 0 };
  if (points >= 400) return { tier: 'Gold', nextTier: 'Platinum', pointsToNext: 1000 - points };
  if (points >= 150) return { tier: 'Silver', nextTier: 'Gold', pointsToNext: 400 - points };
  return { tier: 'Bronze', nextTier: 'Silver', pointsToNext: 150 - points };
}

export async function getBuyerRewards(userId) {
  const user = await User.findOne({ _id: userId, isDeleted: false })
    .select('loyaltyPoints')
    .lean();
  if (!user) {
    throw new AppError(404, 'Buyer not found', 'USER_NOT_FOUND');
  }

  const loyaltyPoints = user.loyaltyPoints ?? 50;
  return {
    loyaltyPoints,
    ...computeTier(loyaltyPoints),
    availableCoupons: getAvailableCoupons(),
  };
}

import { AppError } from '../middlewares/errorHandler.js';
import { Address, Cart, User, Wishlist } from '../models/index.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';
import { signAccessToken, signRefreshToken } from '../utils/jwt.js';
import { removeSafeLocalUpload, saveSafeImage } from '../utils/uploadSecurity.js';

export async function getBuyerProfile(userId) {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) {
    throw new AppError(404, 'Buyer account not found', 'USER_NOT_FOUND');
  }
  return user.toJSON();
}

export async function updateBuyerProfile(userId, { name, email }) {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) {
    throw new AppError(404, 'Buyer account not found', 'USER_NOT_FOUND');
  }

  if (name !== undefined) {
    user.name = name.trim();
  }

  if (email !== undefined) {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      user.email = undefined;
    } else {
      const existing = await User.findOne({
        email: cleanEmail,
        _id: { $ne: user._id },
        isDeleted: false,
      }).select('_id');
      if (existing) {
        throw new AppError(409, 'Email address is already in use', 'EMAIL_EXISTS');
      }
      user.email = cleanEmail;
    }
  }

  await user.save();
  return user.toJSON();
}

export async function changeBuyerPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findOne({ _id: userId, isDeleted: false }).select('+passwordHash');
  if (!user) {
    throw new AppError(404, 'Buyer account not found', 'USER_NOT_FOUND');
  }

  if (user.passwordHash) {
    if (!currentPassword) {
      throw new AppError(400, 'Current password is required', 'CURRENT_PASSWORD_REQUIRED');
    }
    const matches = await verifyPassword(currentPassword, user.passwordHash);
    if (!matches) {
      throw new AppError(401, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
    }
    if (currentPassword === newPassword) {
      throw new AppError(
        400,
        'New password must be different from current password',
        'SAME_PASSWORD'
      );
    }
  }

  user.passwordHash = await hashPassword(newPassword);
  user.tokenVersion += 1;
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
    user: user.toJSON(),
  };
}

export async function updateBuyerAvatar(userId, file) {
  if (!file || !file.buffer) {
    throw new AppError(400, 'Please upload a valid image file', 'FILE_REQUIRED');
  }

  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) {
    throw new AppError(404, 'Buyer account not found', 'USER_NOT_FOUND');
  }

  const newAvatarUrl = await saveSafeImage(file.buffer, 'avatars');
  const oldAvatarUrl = user.avatarUrl;
  user.avatarUrl = newAvatarUrl;
  await user.save();

  if (oldAvatarUrl && oldAvatarUrl !== newAvatarUrl) {
    await removeSafeLocalUpload(oldAvatarUrl);
  }

  return user.toJSON();
}

/**
 * Soft-deletes a buyer account after explicit confirmation (and password check if set),
 * revokes all sessions, removes saved addresses/cart/wishlist, and preserves order records.
 */
export async function deleteBuyerAccount(userId, { confirmText, currentPassword }) {
  if (confirmText !== 'DELETE') {
    throw new AppError(400, 'Please type DELETE to confirm account deletion', 'CONFIRM_REQUIRED');
  }

  const user = await User.findOne({ _id: userId, isDeleted: false }).select('+passwordHash');
  if (!user) {
    throw new AppError(404, 'Buyer account not found', 'USER_NOT_FOUND');
  }

  if (user.passwordHash) {
    if (!currentPassword) {
      throw new AppError(
        400,
        'Enter your current password to delete your account',
        'CURRENT_PASSWORD_REQUIRED'
      );
    }
    const ok = await verifyPassword(currentPassword, user.passwordHash);
    if (!ok) {
      throw new AppError(401, 'Incorrect password', 'INVALID_CURRENT_PASSWORD');
    }
  }

  const oldAvatar = user.avatarUrl;
  user.isDeleted = true;
  user.tokenVersion += 1;
  user.passwordHash = undefined;
  user.avatarUrl = undefined;
  await user.save();

  await Promise.all([
    Address.deleteMany({ userId: user._id }),
    Cart.deleteMany({ userId: user._id }),
    Wishlist.deleteMany({ userId: user._id }),
  ]);

  if (oldAvatar) {
    await removeSafeLocalUpload(oldAvatar);
  }

  return { deleted: true };
}

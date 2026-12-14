import {
  changeBuyerPassword,
  deleteBuyerAccount,
  getBuyerProfile,
  updateBuyerAvatar,
  updateBuyerProfile,
} from '../services/profileService.js';
import { clearRefreshCookie, setRefreshCookie } from '../utils/cookies.js';

export async function handleGetProfile(req, res, next) {
  try {
    const user = await getBuyerProfile(req.user._id);
    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    return next(err);
  }
}

export async function handleUpdateProfile(req, res, next) {
  try {
    const user = await updateBuyerProfile(req.user._id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleChangePassword(req, res, next) {
  try {
    const session = await changeBuyerPassword(req.user._id, req.body);
    setRefreshCookie(res, session.refreshToken);
    return res.status(200).json({
      success: true,
      message: 'Password updated and other sessions logged out',
      data: {
        accessToken: session.accessToken,
        user: session.user,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleUploadAvatar(req, res, next) {
  try {
    const user = await updateBuyerAvatar(req.user._id, req.file);
    return res.status(200).json({
      success: true,
      message: 'Profile photo updated',
      data: { user },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleDeleteAccount(req, res, next) {
  try {
    await deleteBuyerAccount(req.user._id, req.body);
    clearRefreshCookie(res);
    return res.status(200).json({
      success: true,
      message: 'Account deleted and all active sessions revoked',
    });
  } catch (err) {
    return next(err);
  }
}

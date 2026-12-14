import {
  authenticateWithGoogle,
  loginWithPassword,
  refreshUserSession,
  resetPasswordWithToken,
  revokeUserSessions,
  verifyOtpAndAuthenticate,
} from '../services/authService.js';
import { sendOtp } from '../services/otpService.js';
import {
  clearRefreshCookie,
  REFRESH_COOKIE_NAME,
  setRefreshCookie,
} from '../utils/cookies.js';
import { verifyAccessSecretToken, verifyRefreshSecretToken } from '../utils/jwt.js';

export async function handleSendOtp(req, res, next) {
  try {
    const result = await sendOtp(req.body);
    return res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleVerifyOtp(req, res, next) {
  try {
    const result = await verifyOtpAndAuthenticate(req.body);

    if (result.kind === 'session') {
      setRefreshCookie(res, result.refreshToken);
      return res.status(req.body.purpose === 'signup' ? 201 : 200).json({
        success: true,
        data: {
          accessToken: result.accessToken,
          user: result.user,
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handlePasswordLogin(req, res, next) {
  try {
    const session = await loginWithPassword(req.body);
    setRefreshCookie(res, session.refreshToken);
    return res.status(200).json({
      success: true,
      data: {
        accessToken: session.accessToken,
        user: session.user,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleResetPassword(req, res, next) {
  try {
    const result = await resetPasswordWithToken(req.body);
    clearRefreshCookie(res);
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleGoogleLogin(req, res, next) {
  try {
    const result = await authenticateWithGoogle(req.body);
    if (result.kind === 'session') {
      setRefreshCookie(res, result.refreshToken);
      return res.status(200).json({
        success: true,
        data: {
          accessToken: result.accessToken,
          user: result.user,
        },
      });
    }
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleRefreshToken(req, res, next) {
  try {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const session = await refreshUserSession(refreshToken);
    setRefreshCookie(res, session.refreshToken);
    return res.status(200).json({
      success: true,
      data: {
        accessToken: session.accessToken,
        user: session.user,
      },
    });
  } catch (err) {
    clearRefreshCookie(res);
    return next(err);
  }
}

export async function handleLogout(req, res, next) {
  try {
    let targetUserId = req.user?._id;

    if (!targetUserId) {
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        try {
          const accessPayload = verifyAccessSecretToken(authHeader.slice(7).trim());
          if (accessPayload?.type === 'access' && accessPayload.sub) {
            targetUserId = accessPayload.sub;
          }
        } catch {
          // Ignore expired/invalid access token on logout
        }
      }
    }

    if (!targetUserId) {
      const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
      if (refreshToken) {
        try {
          const payload = verifyRefreshSecretToken(refreshToken);
          if (payload?.type === 'refresh' && payload.sub) {
            targetUserId = payload.sub;
          }
        } catch {
          // Ignore invalid refresh cookie on logout
        }
      }
    }

    if (targetUserId) {
      await revokeUserSessions(targetUserId);
    }

    clearRefreshCookie(res);
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (err) {
    return next(err);
  }
}

export function handleGetMe(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
    },
  });
}

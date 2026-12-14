import { AppError } from '../middlewares/errorHandler.js';
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService.js';
import { assertObjectId } from '../utils/objectId.js';

export async function handleListNotifications(req, res, next) {
  try {
    const data = await listUserNotifications(req.user._id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

export async function handleMarkNotificationRead(req, res, next) {
  try {
    assertObjectId(req.params.notificationId, 'notification ID');
    const updated = await markNotificationRead(req.user._id, req.params.notificationId);
    if (!updated) {
      throw new AppError(404, 'Notification not found', 'NOTIFICATION_NOT_FOUND');
    }
    return res.status(200).json({ success: true, data: { notification: updated } });
  } catch (err) {
    return next(err);
  }
}

export async function handleMarkAllNotificationsRead(req, res, next) {
  try {
    const data = await markAllNotificationsRead(req.user._id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

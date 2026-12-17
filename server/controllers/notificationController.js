import Notification from "../models/Notification.js";
import { AppError, asyncHandler } from "../utils/http.js";

export const listNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user.id }).sort({ createdAt: -1 }).limit(40).lean(),
    Notification.countDocuments({ recipient: req.user.id, readAt: null })
  ]);
  res.json({ notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.id },
    { readAt: new Date() },
    { returnDocument: "after" }
  );
  if (!notification) throw new AppError(404, "Notification not found", "NOTIFICATION_NOT_FOUND");
  res.json({ notification });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user.id, readAt: null }, { readAt: new Date() });
  res.json({ updated: true });
});

import Booking from "../models/Booking.js";
import Report from "../models/Report.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import { AppError, asyncHandler } from "../utils/http.js";
import { notifyUser } from "../services/notifications.js";

export const overview = asyncHandler(async (_req, res) => {
  const [users, activeListings, bookings, pendingReports, recentBookings] = await Promise.all([
    User.countDocuments(),
    Room.countDocuments({ status: "active" }),
    Booking.countDocuments(),
    Report.countDocuments({ status: "open" }),
    Booking.find().sort({ createdAt: -1 }).limit(8).populate("tenant", "name").populate("room", "title").lean()
  ]);
  res.json({ stats: { users, activeListings, bookings, pendingReports }, recentBookings });
});

export const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const [users, total] = await Promise.all([
    User.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("name email phone role createdAt emailVerified").lean(),
    User.countDocuments()
  ]);
  res.json({ users, pagination: { page, limit, total } });
});

export const setUserRole = asyncHandler(async (req, res) => {
  if (!["user", "admin"].includes(req.body.role)) throw new AppError(400, "Role must be user or admin");
  if (String(req.params.id) === String(req.user.id) && req.body.role !== "admin") {
    throw new AppError(400, "You cannot remove your own administrator access");
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { returnDocument: "after" }).select("name email role");
  if (!user) throw new AppError(404, "User not found");
  res.json({ user });
});

export const listReports = asyncHandler(async (_req, res) => {
  const reports = await Report.find({ status: "open" }).sort({ createdAt: 1 })
    .populate("reporter", "name email")
    .populate("room", "title owner status location")
    .lean();
  res.json({ reports });
});

export const moderateReport = asyncHandler(async (req, res) => {
  if (!["reviewed", "dismissed"].includes(req.body.status)) throw new AppError(400, "Invalid moderation status");
  const report = await Report.findByIdAndUpdate(req.params.id, { status: req.body.status }, { returnDocument: "after" }).populate("room");
  if (!report) throw new AppError(404, "Report not found");
  if (req.body.status === "reviewed" && report.room) {
    await Room.findByIdAndUpdate(report.room._id, { status: "removed" });
    await notifyUser(report.room.owner, {
      type: "listing.updated",
      title: "Listing removed by moderation",
      message: "A listing was removed after an administrator review.",
      data: { roomId: report.room._id }
    });
  }
  res.json({ report: { id: report.id, status: report.status } });
});

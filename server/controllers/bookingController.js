import Booking from "../models/Booking.js";
import Room from "../models/Room.js";
import { AppError, asyncHandler } from "../utils/http.js";
import { notifyUser } from "../services/notifications.js";

export const createBooking = asyncHandler(async (req, res) => {
  const room = await Room.findOne({
    _id: req.params.roomId,
    status: "active",
    availableFrom: { $lte: req.body.moveInDate }
  });
  if (!room) throw new AppError(404, "This room is unavailable for the selected date", "ROOM_UNAVAILABLE");
  if (String(room.owner) === String(req.user.id)) {
    throw new AppError(400, "You cannot book your own listing", "SELF_BOOKING_NOT_ALLOWED");
  }
  const active = await Booking.findOne({
    tenant: req.user.id,
    room: room.id,
    status: { $in: ["pending", "accepted"] }
  });
  if (active) throw new AppError(409, "You already have an active request for this room", "DUPLICATE_BOOKING");
  const booking = await Booking.create({
    tenant: req.user.id,
    owner: room.owner,
    room: room.id,
    moveInDate: req.body.moveInDate,
    message: req.body.message
  });
  await notifyUser(room.owner, {
    type: "booking.requested",
    title: "New room request",
    message: `Someone requested to view ${room.title}.`,
    data: { bookingId: booking.id, roomId: room.id }
  });
  res.status(201).json({ booking });
});

export const myBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ tenant: req.user.id }).sort({ createdAt: -1 })
    .populate("room", "title rent location images status")
    .populate("owner", "name avatar")
    .lean();
  res.json({ bookings });
});

export const ownerBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ owner: req.user.id }).sort({ createdAt: -1 })
    .populate("room", "title rent location images status")
    .populate("tenant", "name email phone avatar")
    .lean();
  res.json({ bookings });
});

export const updateBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, owner: req.user.id }).populate("room", "title");
  if (!booking) throw new AppError(404, "Booking request not found", "BOOKING_NOT_FOUND");
  if (booking.status !== "pending" || !["accepted", "rejected"].includes(req.body.status)) {
    throw new AppError(409, "This request can no longer be updated", "BOOKING_NOT_PENDING");
  }
  if (req.body.status === "accepted") {
    const claimed = await Room.findOneAndUpdate(
      { _id: booking.room._id, owner: req.user.id, status: "active" },
      { status: "rented" },
      { returnDocument: "after" }
    );
    if (!claimed) throw new AppError(409, "This room is no longer available", "ROOM_ALREADY_BOOKED");
  }
  booking.status = req.body.status;
  booking.decidedAt = new Date();
  try {
    await booking.save();
  } catch (error) {
    if (booking.status === "accepted") await Room.updateOne({ _id: booking.room._id, owner: req.user.id, status: "rented" }, { status: "active" });
    throw error;
  }
  await notifyUser(booking.tenant, {
    type: "booking.updated",
    title: booking.status === "accepted" ? "Request accepted" : "Request declined",
    message: `Your request for ${booking.room.title} was ${booking.status}.`,
    data: { bookingId: booking.id, roomId: booking.room.id, status: booking.status }
  });
  res.json({ booking });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, tenant: req.user.id });
  if (!booking) throw new AppError(404, "Booking request not found", "BOOKING_NOT_FOUND");
  if (!["pending", "accepted"].includes(booking.status)) throw new AppError(409, "This request can no longer be cancelled", "BOOKING_NOT_CANCELLABLE");
  booking.status = "cancelled";
  await booking.save();
  if (booking.status === "cancelled" && await Room.exists({ _id: booking.room, status: "rented" })) {
    const otherAccepted = await Booking.exists({ room: booking.room, status: "accepted" });
    if (!otherAccepted) await Room.updateOne({ _id: booking.room, status: "rented" }, { status: "active" });
  }
  await notifyUser(booking.owner, {
    type: "booking.updated",
    title: "Booking request cancelled",
    message: "A tenant cancelled their room request.",
    data: { bookingId: booking.id, roomId: booking.room, status: booking.status }
  });
  res.json({ booking });
});

import mongoose from "mongoose";
import Room from "../models/Room.js";
import Favourite from "../models/Favourite.js";
import Report from "../models/Report.js";
import Booking from "../models/Booking.js";
import { AppError, asyncHandler } from "../utils/http.js";
import { fuzzyMatches } from "../utils/search.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const parseNumber = (value) => Number.isFinite(Number(value)) ? Number(value) : undefined;

export const searchRooms = asyncHandler(async (req, res) => {
  const {
    q, city, locality, roomType, furnishing, food, genderPreference, sharing,
    minRent, maxRent, minBathrooms, availableFrom, amenities, sort = "recent",
    page = "1", limit = "12"
  } = req.query;
  const query = { status: "active", availableFrom: { $lte: availableFrom ? new Date(availableFrom) : new Date(Date.now() + 365 * 86400000) } };
  if (q) {
    const safeQuery = escapeRegex(String(q).trim().slice(0, 100));
    query.$or = [
      { title: { $regex: safeQuery, $options: "i" } },
      { "location.city": { $regex: safeQuery, $options: "i" } },
      { "location.locality": { $regex: safeQuery, $options: "i" } },
      { "location.landmark": { $regex: safeQuery, $options: "i" } }
    ];
  }
  for (const [field, value] of Object.entries({ "location.city": city, "location.locality": locality, roomType, furnishing, food, genderPreference, sharing })) {
    if (value) query[field] = field.startsWith("location.") ? new RegExp(`^${escapeRegex(String(value))}$`, "i") : value;
  }
  const min = parseNumber(minRent);
  const max = parseNumber(maxRent);
  if (min !== undefined || max !== undefined) query.rent = { ...(min !== undefined && { $gte: min }), ...(max !== undefined && { $lte: max }) };
  if (parseNumber(minBathrooms) !== undefined) query.bathrooms = { $gte: Number(minBathrooms) };
  if (amenities) query.amenities = { $all: String(amenities).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 15) };
  const sortMap = {
    recent: { createdAt: -1 },
    "price-low": { rent: 1, createdAt: -1 },
    "price-high": { rent: -1, createdAt: -1 },
    relevance: { createdAt: -1 }
  };
  const currentPage = Math.max(1, parseNumber(page) || 1);
  const pageSize = Math.min(24, Math.max(1, parseNumber(limit) || 12));
  const isRelevanceSort = sort === "relevance" && Boolean(q?.trim());
  const roomQuery = isRelevanceSort
    ? Room.aggregate([
      { $match: query },
      { $addFields: { relevanceScore: { $add: [
        { $cond: [{ $regexMatch: { input: "$title", regex: escapeRegex(String(q).trim().slice(0, 100)), options: "i" } }, 4, 0] },
        { $cond: [{ $regexMatch: { input: "$location.locality", regex: escapeRegex(String(q).trim().slice(0, 100)), options: "i" } }, 3, 0] },
        { $cond: [{ $regexMatch: { input: "$location.city", regex: escapeRegex(String(q).trim().slice(0, 100)), options: "i" } }, 2, 0] },
        { $cond: [{ $regexMatch: { input: "$location.landmark", regex: escapeRegex(String(q).trim().slice(0, 100)), options: "i" } }, 1, 0] }
      ] } } },
      { $sort: { relevanceScore: -1, createdAt: -1 } },
      { $skip: (currentPage - 1) * pageSize },
      { $limit: pageSize },
      { $lookup: { from: "users", localField: "owner", foreignField: "_id", pipeline: [{ $project: { name: 1, avatar: 1 } }], as: "owner" } },
      { $unwind: { path: "$owner", preserveNullAndEmptyArrays: true } },
      { $project: { title: 1, description: 1, rent: 1, deposit: 1, location: 1, roomType: 1, sharing: 1, furnishing: 1, amenities: 1, images: 1, availableFrom: 1, createdAt: 1, owner: 1 } }
    ]).exec()
    : Room.find(query).sort(sortMap[sort] || sortMap.recent).skip((currentPage - 1) * pageSize).limit(pageSize)
      .select("title description rent deposit location roomType sharing furnishing amenities images availableFrom createdAt owner")
      .populate("owner", "name avatar")
      .lean();
  const [rooms, total] = await Promise.all([roomQuery, Room.countDocuments(query)]);
  res.json({ rooms, pagination: { page: currentPage, limit: pageSize, total, pages: Math.ceil(total / pageSize) } });
});

export const suggestions = asyncHandler(async (req, res) => {
  const term = String(req.query.q || "").trim().slice(0, 80);
  if (term.length < 1) return res.json({ suggestions: [] });
  const regex = new RegExp(escapeRegex(term), "i");
  const [cities, localities, rooms] = await Promise.all([
    Room.distinct("location.city", { status: "active", "location.city": regex }),
    Room.distinct("location.locality", { status: "active", "location.locality": regex }),
    Room.find({ status: "active", title: regex }).select("title location.city location.locality").limit(5).lean()
  ]);
  const suggestionsList = [
    ...cities.slice(0, 5).map((value) => ({ value, type: "city" })),
    ...localities.slice(0, 7).map((value) => ({ value, type: "locality" })),
    ...rooms.map((room) => ({ value: room.title, type: "property", city: room.location.city, locality: room.location.locality }))
  ];
  if (suggestionsList.length < 12 && term.length >= 4) {
    const recentRooms = await Room.find({ status: "active" }).sort({ createdAt: -1 }).limit(800)
      .select("title location.city location.locality").lean();
    const fuzzyCandidates = [
      ...recentRooms.flatMap((room) => [
        { value: room.location.city, type: "city" },
        { value: room.location.locality, type: "locality" },
        { value: room.title, type: "property", city: room.location.city, locality: room.location.locality }
      ])
    ];
    const known = new Set(suggestionsList.map((item) => `${item.type}:${item.value.toLowerCase()}`));
    const firstByValue = new Map();
    for (const candidate of fuzzyCandidates) {
      const key = `${candidate.type}:${candidate.value.toLowerCase()}`;
      if (!known.has(key) && !firstByValue.has(key)) firstByValue.set(key, candidate);
    }
    const ranked = fuzzyMatches([...firstByValue.keys()].map((key) => key.slice(key.indexOf(":") + 1)), term);
    for (const value of ranked) {
      const candidate = [...firstByValue.values()].find((item) => item.value.toLowerCase() === value);
      if (candidate) suggestionsList.push(candidate);
      if (suggestionsList.length >= 12) break;
    }
  }
  res.json({ suggestions: suggestionsList.slice(0, 12) });
});

export const roomDetails = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(404, "Room not found", "ROOM_NOT_FOUND");
  const room = await Room.findOne({ _id: req.params.id, status: { $in: ["active", "rented"] } })
    .populate("owner", "name avatar createdAt")
    .lean();
  if (!room) throw new AppError(404, "Room not found", "ROOM_NOT_FOUND");
  const mayViewAddress = req.user && (
    String(room.owner._id) === String(req.user.id) ||
    await Booking.exists({ room: room._id, tenant: req.user.id, status: "accepted" })
  );
  if (!mayViewAddress) {
    delete room.location.address;
    delete room.location.coordinates;
  }
  await Room.updateOne({ _id: room._id }, { $inc: { views: 1 } });
  const similar = await Room.find({
    _id: { $ne: room._id },
    status: "active",
    "location.city": room.location.city,
    roomType: room.roomType
  }).sort({ createdAt: -1 }).limit(3).select("title rent location images roomType").lean();
  res.json({ room, similar });
});

export const createRoom = asyncHandler(async (req, res) => {
  const room = await Room.create({ ...req.body, owner: req.user.id });
  res.status(201).json({ room });
});

export const updateRoom = asyncHandler(async (req, res) => {
  const room = await Room.findOne({ _id: req.params.id, owner: req.user.id });
  if (!room) throw new AppError(404, "Listing not found", "ROOM_NOT_FOUND");
  if (req.body.status && await Booking.exists({ room: room._id, status: "accepted" })) {
    throw new AppError(409, "An accepted booking prevents changing this room's availability", "ROOM_ALREADY_BOOKED");
  }
  Object.assign(room, req.body);
  await room.save();
  res.json({ room });
});

export const deleteRoom = asyncHandler(async (req, res) => {
  const acceptedBooking = await Booking.exists({ room: req.params.id, owner: req.user.id, status: "accepted" });
  if (acceptedBooking) throw new AppError(409, "An accepted booking prevents removing this listing", "ROOM_ALREADY_BOOKED");
  const room = await Room.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id, status: { $ne: "removed" } },
    { status: "removed" },
    { returnDocument: "after" }
  );
  if (!room) throw new AppError(404, "Listing not found", "ROOM_NOT_FOUND");
  res.json({ room });
});

export const myRooms = asyncHandler(async (req, res) => {
  const rooms = await Room.find({ owner: req.user.id, status: { $ne: "removed" } }).sort({ updatedAt: -1 }).lean();
  res.json({ rooms });
});

export const toggleFavourite = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(404, "Room not found", "ROOM_NOT_FOUND");
  const room = await Room.findOne({ _id: req.params.id, status: "active" }).select("_id");
  if (!room) throw new AppError(404, "Room not found", "ROOM_NOT_FOUND");
  const existing = await Favourite.findOne({ user: req.user.id, room: room._id });
  if (existing) {
    await existing.deleteOne();
    return res.json({ favourite: false });
  }
  await Favourite.create({ user: req.user.id, room: room._id });
  res.status(201).json({ favourite: true });
});

export const listFavourites = asyncHandler(async (req, res) => {
  const favourites = await Favourite.find({ user: req.user.id }).populate({
    path: "room",
    match: { status: "active" },
    select: "title rent location roomType images availableFrom"
  }).lean();
  res.json({ rooms: favourites.map((item) => item.room).filter(Boolean) });
});

export const reportRoom = asyncHandler(async (req, res) => {
  const room = await Room.findOne({ _id: req.params.id, status: "active" }).select("_id");
  if (!room) throw new AppError(404, "Room not found", "ROOM_NOT_FOUND");
  const report = await Report.create({ reporter: req.user.id, room: room._id, reason: req.body.reason, details: req.body.details });
  res.status(201).json({ report: { id: report.id, status: report.status } });
});

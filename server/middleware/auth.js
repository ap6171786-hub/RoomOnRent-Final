import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AppError, asyncHandler } from "../utils/http.js";

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies.accessToken || req.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new AppError(401, "Please sign in to continue", "AUTH_REQUIRED");
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch {
    throw new AppError(401, "Your session has expired", "SESSION_EXPIRED");
  }
  if (payload.type !== "access") throw new AppError(401, "Invalid access token", "INVALID_TOKEN");
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, "Account no longer exists", "ACCOUNT_NOT_FOUND");
  req.user = user;
  next();
});

export const requireAdmin = (req, _res, next) => {
  if (req.user?.role !== "admin") return next(new AppError(403, "Administrator access required", "FORBIDDEN"));
  next();
};

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies.accessToken || req.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    if (payload.type === "access") req.user = await User.findById(payload.sub);
  } catch {
    req.user = null;
  }
  next();
});

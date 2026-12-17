import crypto from "node:crypto";
import jwt from "jsonwebtoken";

export function createAccessToken(userId) {
  return jwt.sign({ sub: userId, type: "access" }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: `${process.env.ACCESS_TOKEN_MINUTES || 15}m`
  });
}

export function createRefreshToken(userId, tokenId) {
  return jwt.sign({ sub: userId, jti: tokenId, type: "refresh" }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: `${process.env.REFRESH_TOKEN_DAYS || 30}d`
  });
}

export const tokenHash = (token) => crypto.createHash("sha256").update(token).digest("hex");
export const opaqueToken = () => crypto.randomBytes(32).toString("hex");

export function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: process.env.COOKIE_SAME_SITE || "lax",
    path: "/",
    maxAge
  };
}

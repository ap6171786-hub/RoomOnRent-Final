import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AppError, asyncHandler, publicUser } from "../utils/http.js";
import { cookieOptions, createAccessToken, createRefreshToken, opaqueToken, tokenHash } from "../utils/tokens.js";
import { emailConfigured, sendEmail } from "../services/mailer.js";
import { sendSms } from "../services/sms.js";

const day = 24 * 60 * 60 * 1000;

function setSessionCookies(res, user, refreshToken) {
  res.cookie("accessToken", createAccessToken(user.id), cookieOptions(Number(process.env.ACCESS_TOKEN_MINUTES || 15) * 60 * 1000));
  res.cookie("refreshToken", refreshToken, cookieOptions(Number(process.env.REFRESH_TOKEN_DAYS || 30) * day));
}

async function createSession(user, res) {
  const id = opaqueToken();
  const refreshToken = createRefreshToken(user.id, id);
  user.refreshSessions.push({
    tokenHash: tokenHash(refreshToken),
    expiresAt: new Date(Date.now() + Number(process.env.REFRESH_TOKEN_DAYS || 30) * day)
  });
  user.refreshSessions = user.refreshSessions.filter((session) => session.expiresAt > new Date()).slice(-10);
  await user.save();
  setSessionCookies(res, user, refreshToken);
  return publicUser(user);
}

export const signup = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  const user = await User.create({ name, email, phone, passwordHash: await bcrypt.hash(password, 12) });
  const verificationToken = opaqueToken();
  user.verificationTokenHash = tokenHash(verificationToken);
  user.verificationExpiresAt = new Date(Date.now() + day);
  await user.save();
  const sent = await sendEmail({
    to: user.email,
    subject: "Verify your RoomOnRent email",
    text: `Verify your email using this link: ${(process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim()}/verify-email?token=${verificationToken}\nThe link expires in 24 hours.`
  });
  const profile = await createSession(user, res);
  res.status(201).json({ user: profile, emailVerificationSent: sent });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const token = String(req.body.token || "");
  const user = await User.findOne({
    verificationTokenHash: tokenHash(token),
    verificationExpiresAt: { $gt: new Date() }
  });
  if (!user) throw new AppError(400, "Verification link is invalid or expired", "INVALID_VERIFICATION_TOKEN");
  user.emailVerified = true;
  user.verificationTokenHash = undefined;
  user.verificationExpiresAt = undefined;
  await user.save();
  res.json({ user: publicUser(user) });
});

export const resendEmailVerification = asyncHandler(async (req, res) => {
  if (req.user.emailVerified) throw new AppError(409, "Your email is already verified", "EMAIL_ALREADY_VERIFIED");
  const verificationToken = opaqueToken();
  req.user.verificationTokenHash = tokenHash(verificationToken);
  req.user.verificationExpiresAt = new Date(Date.now() + day);
  await req.user.save();
  const sent = await sendEmail({
    to: req.user.email,
    subject: "Verify your RoomOnRent email",
    text: `Verify your email using this link: ${(process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim()}/verify-email?token=${verificationToken}\nThe link expires in 24 hours.`
  });
  if (!sent) throw new AppError(503, "Email verification is not configured", "EMAIL_NOT_CONFIGURED");
  res.status(202).json({ message: "A new verification link was sent" });
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+passwordHash");
  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new AppError(401, "Email or password is incorrect", "INVALID_CREDENTIALS");
  }
  res.json({ user: await createSession(user, res) });
});

export const startPhoneOtp = asyncHandler(async (req, res) => {
  const code = String(crypto.randomInt(100000, 1000000));
  const user = await User.findOneAndUpdate(
    { phone: req.body.phone },
    { otpHash: tokenHash(code), otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000), otpAttempts: 0 },
    { returnDocument: "after" }
  );
  if (!user) throw new AppError(404, "No account is registered with this phone number", "ACCOUNT_NOT_FOUND");
  await sendSms(user.phone, `Your RoomOnRent sign-in code is ${code}. It expires in 5 minutes.`);
  res.status(202).json({ message: "A verification code was sent" });
});

export const verifyPhoneOtp = asyncHandler(async (req, res) => {
  const user = await User.findOne({ phone: req.body.phone, otpExpiresAt: { $gt: new Date() } });
  if (!user || user.otpAttempts >= 5 || user.otpHash !== tokenHash(req.body.code)) {
    if (user) {
      user.otpAttempts += 1;
      await user.save();
    }
    throw new AppError(401, "The verification code is invalid or expired", "INVALID_OTP");
  }
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  user.otpAttempts = 0;
  user.phoneVerified = true;
  await user.save();
  res.json({ user: await createSession(user, res) });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) throw new AppError(401, "Session expired. Please sign in again.", "REFRESH_REQUIRED");
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError(401, "Session expired. Please sign in again.", "INVALID_REFRESH_TOKEN");
  }
  const user = await User.findById(payload.sub);
  const hash = tokenHash(token);
  if (payload.type !== "refresh" || !user) throw new AppError(401, "Invalid session", "INVALID_REFRESH_TOKEN");
  const sessionIndex = user.refreshSessions.findIndex((session) => session.tokenHash === hash && session.expiresAt > new Date());
  if (sessionIndex < 0) throw new AppError(401, "Session expired. Please sign in again.", "INVALID_REFRESH_TOKEN");
  user.refreshSessions.splice(sessionIndex, 1);
  await user.save();
  res.cookie("refreshToken", "", { ...cookieOptions(0), maxAge: 0 });
  res.json({ user: await createSession(user, res) });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      const user = await User.findById(payload.sub);
      if (user) {
        user.refreshSessions = user.refreshSessions.filter((session) => session.tokenHash !== tokenHash(token));
        await user.save();
      }
    } catch {
      // An expired token is already unusable.
    }
  }
  res.clearCookie("accessToken", cookieOptions(0));
  res.clearCookie("refreshToken", cookieOptions(0));
  res.status(204).end();
});

export const forgotPassword = asyncHandler(async (req, res) => {
  if (!emailConfigured()) throw new AppError(503, "Password reset email is not configured", "EMAIL_NOT_CONFIGURED");
  const user = await User.findOne({ email: req.body.email });
  if (!user) return res.status(202).json({ message: "If an account exists, a reset link will be sent" });
  const token = opaqueToken();
  user.passwordResetTokenHash = tokenHash(token);
  user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();
  const sent = await sendEmail({
    to: user.email,
    subject: "Reset your RoomOnRent password",
    text: `Reset your password using this link: ${(process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim()}/reset-password?token=${token}\nThe link expires in 30 minutes.`
  });
  if (!sent) throw new AppError(503, "Password reset email is not configured", "EMAIL_NOT_CONFIGURED");
  res.status(202).json({ message: "If an account exists, a reset link will be sent" });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash(req.body.token),
    passwordResetExpiresAt: { $gt: new Date() }
  }).select("+passwordHash");
  if (!user) throw new AppError(400, "Reset link is invalid or expired", "INVALID_RESET_TOKEN");
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.refreshSessions = [];
  await user.save();
  res.json({ message: "Password updated. Please sign in again." });
});

export const currentUser = asyncHandler(async (req, res) => res.json({ user: publicUser(req.user) }));

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  for (const key of ["name", "phone", "avatar"]) if (req.body[key] !== undefined) updates[key] = key === "phone" && !req.body.phone ? undefined : req.body[key];
  if (req.body.phone !== undefined && req.body.phone !== req.user.phone) {
    updates.phoneVerified = false;
  }
  Object.assign(req.user, updates);
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("+passwordHash");
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new AppError(400, "Current password is incorrect", "INVALID_PASSWORD");
  }
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  user.refreshSessions = [];
  await user.save();
  res.json({ message: "Password changed. Sign in again on your other devices." });
});

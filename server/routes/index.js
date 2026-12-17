import { Router } from "express";
import multer from "multer";
import { rateLimit } from "express-rate-limit";
import { optionalAuth, requireAdmin, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError, asyncHandler } from "../utils/http.js";
import * as auth from "../controllers/authController.js";
import * as rooms from "../controllers/roomController.js";
import * as bookings from "../controllers/bookingController.js";
import * as notifications from "../controllers/notificationController.js";
import * as admin from "../controllers/adminController.js";
import { recommend } from "../controllers/aiController.js";
import { bookingSchema, changePasswordSchema, emailSchema, loginSchema, otpStartSchema, otpVerifySchema, profileSchema, resetPasswordSchema, roomSchema, signupSchema } from "../schemas/index.js";
import { uploadImage, uploadRoomImage, validateImageBuffer } from "../services/upload.js";

const router = Router();
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: "draft-7", legacyHeaders: false });
const suggestionsLimit = rateLimit({ windowMs: 60 * 1000, limit: 90, standardHeaders: "draft-7", legacyHeaders: false });
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new AppError(400, "Only JPG, PNG, and WebP images are allowed", "INVALID_IMAGE_TYPE"));
    }
    callback(null, true);
  }
});

router.get("/health", (_req, res) => res.json({ status: "ok", service: "roomonrent-api" }));
router.post("/auth/signup", authLimit, validate(signupSchema), auth.signup);
router.post("/auth/login", authLimit, validate(loginSchema), auth.login);
router.post("/auth/phone/start", authLimit, validate(otpStartSchema), auth.startPhoneOtp);
router.post("/auth/phone/verify", authLimit, validate(otpVerifySchema), auth.verifyPhoneOtp);
router.post("/auth/email/verify", authLimit, auth.verifyEmail);
router.post("/auth/email/resend", requireAuth, auth.resendEmailVerification);
router.post("/auth/password/forgot", authLimit, validate(emailSchema), auth.forgotPassword);
router.post("/auth/password/reset", authLimit, validate(resetPasswordSchema), auth.resetPassword);
router.post("/auth/refresh", auth.refresh);
router.post("/auth/logout", auth.logout);
router.get("/auth/me", requireAuth, auth.currentUser);
router.patch("/auth/profile", requireAuth, validate(profileSchema), auth.updateProfile);
router.patch("/auth/password", requireAuth, validate(changePasswordSchema), auth.changePassword);

router.get("/rooms/suggestions", suggestionsLimit, rooms.suggestions);
router.get("/rooms", rooms.searchRooms);
router.get("/rooms/mine", requireAuth, rooms.myRooms);
router.get("/rooms/:id", optionalAuth, rooms.roomDetails);
router.post("/rooms", requireAuth, validate(roomSchema), rooms.createRoom);
router.patch("/rooms/:id", requireAuth, validate(roomSchema.partial()), rooms.updateRoom);
router.delete("/rooms/:id", requireAuth, rooms.deleteRoom);
router.post("/rooms/:id/favourite", requireAuth, rooms.toggleFavourite);
router.post("/rooms/:id/report", requireAuth, rooms.reportRoom);
router.get("/favourites", requireAuth, rooms.listFavourites);
router.post("/uploads/images", requireAuth, imageUpload.array("images", 8), asyncHandler(async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: "Choose at least one image", code: "IMAGES_REQUIRED" });
  req.files.forEach((file) => validateImageBuffer(file.buffer, file.mimetype));
  res.status(201).json({ images: await Promise.all(req.files.map((file) => uploadRoomImage(file.buffer))) });
}));
router.post("/uploads/avatar", requireAuth, imageUpload.single("image"), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose an image", code: "IMAGE_REQUIRED" });
  validateImageBuffer(req.file.buffer, req.file.mimetype);
  req.user.avatar = await uploadImage(req.file.buffer, "roomonrent/avatars");
  await req.user.save();
  res.status(201).json({ avatar: req.user.avatar });
}));

router.post("/rooms/:roomId/bookings", requireAuth, validate(bookingSchema), bookings.createBooking);
router.get("/bookings/mine", requireAuth, bookings.myBookings);
router.get("/bookings/owner", requireAuth, bookings.ownerBookings);
router.patch("/bookings/:id", requireAuth, bookings.updateBooking);
router.post("/bookings/:id/cancel", requireAuth, bookings.cancelBooking);

router.get("/notifications", requireAuth, notifications.listNotifications);
router.patch("/notifications/read-all", requireAuth, notifications.markAllRead);
router.patch("/notifications/:id/read", requireAuth, notifications.markNotificationRead);
router.post("/assistant/recommend", requireAuth, recommend);

router.get("/admin/overview", requireAuth, requireAdmin, admin.overview);
router.get("/admin/users", requireAuth, requireAdmin, admin.listUsers);
router.patch("/admin/users/:id/role", requireAuth, requireAdmin, admin.setUserRole);
router.get("/admin/reports", requireAuth, requireAdmin, admin.listReports);
router.patch("/admin/reports/:id", requireAuth, requireAdmin, admin.moderateReport);

export default router;

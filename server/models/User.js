import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const refreshSessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, trim: true, sparse: true, unique: true },
  passwordHash: { type: String, select: false },
  avatar: { type: String, default: "" },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  emailVerified: { type: Boolean, default: false },
  phoneVerified: { type: Boolean, default: false },
  verificationTokenHash: String,
  verificationExpiresAt: Date,
  passwordResetTokenHash: String,
  passwordResetExpiresAt: Date,
  otpHash: String,
  otpExpiresAt: Date,
  otpAttempts: { type: Number, default: 0 },
  refreshSessions: { type: [refreshSessionSchema], default: [] }
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

userSchema.methods.comparePassword = function comparePassword(password) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(password, this.passwordHash);
};
userSchema.index({ verificationExpiresAt: 1 }, { expireAfterSeconds: 86400, sparse: true });

export default mongoose.model("User", userSchema);

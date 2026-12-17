import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true, index: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  moveInDate: { type: Date, required: true },
  message: { type: String, trim: true, maxlength: 1000, default: "" },
  status: { type: String, enum: ["pending", "accepted", "rejected", "cancelled", "completed"], default: "pending", index: true },
  decidedAt: Date
}, { timestamps: true });

bookingSchema.index({ tenant: 1, room: 1 }, {
  unique: true,
  partialFilterExpression: { status: { $in: ["pending", "accepted"] } }
});
bookingSchema.index({ owner: 1, status: 1, createdAt: -1 });
bookingSchema.index({ room: 1, status: 1 }, {
  unique: true,
  partialFilterExpression: { status: "accepted" }
});

export default mongoose.model("Booking", bookingSchema);

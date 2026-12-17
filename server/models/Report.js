import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  reason: { type: String, required: true, trim: true, maxlength: 100 },
  details: { type: String, trim: true, maxlength: 1000, default: "" },
  status: { type: String, enum: ["open", "reviewed", "dismissed"], default: "open", index: true }
}, { timestamps: true });

reportSchema.index({ reporter: 1, room: 1 }, { unique: true });
export default mongoose.model("Report", reportSchema);

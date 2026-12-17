import mongoose from "mongoose";

const favouriteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true }
}, { timestamps: true });

favouriteSchema.index({ user: 1, room: 1 }, { unique: true });
export default mongoose.model("Favourite", favouriteSchema);

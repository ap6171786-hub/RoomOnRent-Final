import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 8, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 30, maxlength: 5000 },
  rent: { type: Number, required: true, min: 1, index: true },
  deposit: { type: Number, required: true, min: 0 },
  location: {
    city: { type: String, required: true, trim: true },
    locality: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true, default: "" },
    coordinates: {
      type: { type: String, enum: ["Point"] },
      coordinates: { type: [Number], validate: {
        validator: (value) => !value?.length || (value.length === 2 && value.every(Number.isFinite)),
        message: "Coordinates must be [longitude, latitude]"
      } }
    }
  },
  roomType: { type: String, enum: ["Private room", "Shared room", "PG", "1 BHK", "2 BHK", "3+ BHK"], required: true },
  sharing: { type: String, enum: ["Private", "2 sharing", "3 sharing", "4+ sharing"], default: "Private" },
  bedrooms: { type: Number, min: 1, max: 20, default: 1 },
  bathrooms: { type: Number, min: 1, max: 20, default: 1 },
  furnishing: { type: String, enum: ["Unfurnished", "Semi-furnished", "Fully furnished"], required: true },
  amenities: { type: [String], default: [] },
  food: { type: String, enum: ["Not included", "Vegetarian", "Veg and non-veg"], default: "Not included" },
  genderPreference: { type: String, enum: ["Any", "Women", "Men"], default: "Any" },
  availableFrom: { type: Date, required: true },
  images: { type: [String], default: [], validate: [(images) => images.length <= 8, "Maximum 8 images"] },
  contactPreference: { type: String, enum: ["In-app", "Phone after request"], default: "In-app" },
  status: { type: String, enum: ["draft", "active", "paused", "removed", "rented"], default: "active", index: true },
  views: { type: Number, default: 0 }
}, { timestamps: true });

roomSchema.index({ "location.city": 1, "location.locality": 1, status: 1 });
roomSchema.index({ title: "text", "location.city": "text", "location.locality": "text", description: "text" });
roomSchema.index({ "location.coordinates": "2dsphere" });
roomSchema.index({ status: 1, rent: 1, createdAt: -1 });

export default mongoose.model("Room", roomSchema);

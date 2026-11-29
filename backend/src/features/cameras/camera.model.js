import mongoose from "mongoose";

const cameraSchema = new mongoose.Schema(
  {
    cameraId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    location: {
      address: { type: String, required: true, trim: true, maxlength: 250 },
      area: { type: String, required: true, trim: true, maxlength: 120 },
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
    },
    source: { type: String, enum: ["SIMULATED", "CCTV"], default: "SIMULATED" },
    status: { type: String, enum: ["ONLINE", "OFFLINE"], default: "OFFLINE" },
    lastSeenAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model("Camera", cameraSchema);

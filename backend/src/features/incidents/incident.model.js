import mongoose from "mongoose";

const historySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "RESOLVED", "REJECTED"],
      required: true,
    },
    at: { type: Date, required: true, default: Date.now },
    by: { type: String, required: true, maxlength: 120 },
    note: { type: String, default: "", maxlength: 1000 },
  },
  { _id: false },
);

const incidentSchema = new mongoose.Schema(
  {
    incidentId: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      enum: ["POTHOLE", "GARBAGE"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "RESOLVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    location: {
      address: { type: String, required: true },
      area: { type: String, required: true },
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
    },
    camera: {
      cameraRef: { type: mongoose.Schema.Types.ObjectId, ref: "Camera" },
      id: { type: String, required: true },
      name: { type: String, required: true },
      source: { type: String, enum: ["SIMULATED", "CCTV"], required: true },
    },
    videoJobId: { type: String, default: null, index: true },
    trackKey: { type: String, default: null },
    detectedAt: { type: Date, required: true, index: true },
    imageUrl: { type: String, default: null },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true },
);

incidentSchema.index(
  { videoJobId: 1, trackKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      videoJobId: { $type: "string" },
      trackKey: { $type: "string" },
    },
  },
);
incidentSchema.index({ status: 1, detectedAt: -1 });
export default mongoose.model("Incident", incidentSchema);

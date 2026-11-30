import mongoose from "mongoose";

const videoJobSchema = new mongoose.Schema(
  {
    jobId: { type: String, unique: true, required: true, index: true },
    fileName: { type: String, required: true },
    storedName: { type: String, required: true },
    filePath: { type: String, required: true, select: false },
    fileSize: { type: Number, required: true },
    mimeType: { type: String, required: true },
    cameraRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Camera",
      required: true,
    },
    camera: { id: String, name: String },
    status: {
      type: String,
      enum: ["QUEUED", "PROCESSING", "COMPLETED", "FAILED"],
      default: "QUEUED",
      index: true,
    },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    attempts: { type: Number, default: 0 },
    lockedAt: { type: Date, default: null },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    completedAt: { type: Date, default: null },
    error: { type: String, default: null, maxlength: 1000 },
    summary: {
      potholes: Number,
      garbage: Number,
      framesAnalyzed: Number,
      durationSeconds: Number,
    },
    detections: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true },
);

videoJobSchema.index({ status: 1, createdAt: 1 });
export default mongoose.model("VideoJob", videoJobSchema);

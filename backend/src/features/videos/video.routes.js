import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";
import { uploadVideo, videoStatus, listVideos } from "./video.controller.js";
import { HttpError } from "../../utils/httpError.js";

const router = Router();
const uploadDir = path.resolve(process.env.UPLOAD_DIR || "uploads", "videos");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) =>
    cb(
      null,
      `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`,
    ),
});
const allowed = new Set([".mp4", ".avi", ".mov"]);
const upload = multer({
  storage,
  limits: {
    fileSize: Number(process.env.MAX_VIDEO_SIZE_MB || 500) * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.has(ext))
      return cb(
        new HttpError(415, "Only MP4, AVI and MOV files are accepted."),
      );
    cb(null, true);
  },
});

// Demo video ingestion is an administrative-only capability.
router.use(authenticate, authorize("ADMIN"));
const videoUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.user.id,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Upload limit reached. Try again later." },
});
router.get("/", listVideos);
router.post("/upload", videoUploadLimiter, upload.single("video"), uploadVideo);
router.get("/:id/status", videoStatus);
export default router;

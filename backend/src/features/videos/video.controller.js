import path from "node:path";
import { open } from "node:fs/promises";
import fs from "node:fs";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { HttpError } from "../../utils/httpError.js";
import { createVideoJob, getVideoJob, listVideoJobs } from "./video.service.js";

export const uploadVideo = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "Select a video file.");
  const handle = await open(req.file.path, "r");
  const signature = Buffer.alloc(12);
  try {
    await handle.read(signature, 0, 12, 0);
  } finally {
    await handle.close();
  }
  const ext = path.extname(req.file.originalname).toLowerCase();
  const isMp4OrMov =
    (ext === ".mp4" || ext === ".mov") &&
    signature.toString("ascii", 4, 8) === "ftyp";
  const isAvi =
    ext === ".avi" &&
    signature.toString("ascii", 0, 4) === "RIFF" &&
    signature.toString("ascii", 8, 12) === "AVI ";
  if (!isMp4OrMov && !isAvi) {
    await (
      await import("node:fs/promises")
    )
      .unlink(req.file.path)
      .catch(() => {});
    throw new HttpError(
      415,
      "The uploaded file does not appear to be a valid MP4, MOV or AVI video.",
    );
  }
  if (typeof req.body.cameraId !== "string" || !req.body.cameraId.trim()) {
    fs.promises.unlink(req.file.path).catch(() => {});
    throw new HttpError(400, "Select a camera.");
  }
  const video = await createVideoJob(req.file, req.body.cameraId, req.user.id);
  res.status(202).json({ video });
});

export const videoStatus = asyncHandler(async (req, res) => {
  const video = await getVideoJob(req.params.id, req.user);
  res.json({ video });
});

export const listVideos = asyncHandler(async (req, res) => {
  const videos = await listVideoJobs();
  res.json({ videos });
});

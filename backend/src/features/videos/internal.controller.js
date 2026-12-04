import fs from "node:fs";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { HttpError } from "../../utils/httpError.js";
import {
  claimNextVideoJob,
  claimVideoJob,
  getJobFile,
  updateJobProgress,
  completeJob,
  failJob,
} from "./video.service.js";
import { createIncidentFromDetection } from "../incidents/incident.service.js";

export const nextJob = asyncHandler(async (req, res) => {
  const job = await claimNextVideoJob();
  if (!job) return res.status(204).send();
  res.json({
    job: {
      id: job.jobId,
      fileName: job.fileName,
      camera: job.camera,
      fileSize: job.fileSize,
    },
  });
});

export const downloadJobFile = asyncHandler(async (req, res) => {
  const file = await getJobFile(req.params.id);
  if (!fs.existsSync(file.filePath))
    throw new HttpError(404, "Uploaded video file is unavailable.");
  res.download(file.filePath, file.fileName);
});

export const progressJob = asyncHandler(async (req, res) => {
  await updateJobProgress(req.params.id, Number(req.body.progress));
  res.json({ success: true });
});

export const claimSpecificJob = asyncHandler(async (req, res) => {
  const job = await claimVideoJob(req.params.id);

  if (!job) {
    return res.status(409).json({
      message: "Job is unavailable or has already been claimed.",
    });
  }

  res.json({
    job: {
      id: job.jobId,
      fileName: job.fileName,
      camera: job.camera,
      fileSize: job.fileSize,
    },
  });
});

export const resultJob = asyncHandler(async (req, res) => {
  const { summary, detections } = req.body;
  if (!summary || !Array.isArray(detections))
    throw new HttpError(400, "Invalid processing result.");
  const job = await (
    await import("./videoJob.model.js")
  ).default.findOne({ jobId: req.params.id });
  if (!job) throw new HttpError(404, "Video job not found.");

  const saved = [];
  for (const detection of detections.slice(0, 100)) {
    const incident = await createIncidentFromDetection({
      cameraId: job.camera.id,
      videoJobId: job.jobId,
      detection,
    });
    saved.push({
      id: incident.id,
      type: incident.type,
      confidence: incident.confidence,
      frameTime: detection.frameTime || "",
    });
  }
  const completed = await (
    await import("./video.service.js")
  ).completeJob(req.params.id, {
    summary,
    detections: saved,
  });
  res.json({ video: completed, incidentsCreated: saved.length });
});

export const failVideoJob = asyncHandler(async (req, res) => {
  const video = await (
    await import("./video.service.js")
  ).failJob(req.params.id, req.body.error);
  res.json({ video });
});

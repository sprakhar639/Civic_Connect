import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import VideoJob from "./videoJob.model.js";
import Camera from "../cameras/camera.model.js";
import { HttpError } from "../../utils/httpError.js";

export async function createVideoJob(file, cameraId, userId) {
  const camera = await Camera.findOne({ cameraId, active: true });
  if (!camera) {
    await fs.unlink(file.path).catch(() => {});
    throw new HttpError(404, "Selected camera was not found.");
  }
  const jobId = `VID-${randomUUID()}`;
  const job = await VideoJob.create({
    jobId,
    fileName: file.originalname,
    storedName: file.filename,
    filePath: file.path,
    fileSize: file.size,
    mimeType: file.mimetype,
    cameraRef: camera._id,
    camera: { id: camera.cameraId, name: camera.name },
    createdBy: userId,
  });
  return serializeJob(job);
}

export function serializeJob(job) {
  const v = job.toObject ? job.toObject() : job;
  return {
    id: v.jobId,
    fileName: v.fileName,
    fileSize: v.fileSize,
    camera: v.camera,
    status: v.status,
    progress: v.progress,
    createdAt: v.createdAt,
    completedAt: v.completedAt,
    error: v.error,
    summary: v.summary,
    detections: v.detections || [],
  };
}

export async function listVideoJobs() {
  const jobs = await VideoJob.find({}).sort({ createdAt: -1 }).limit(100);
  return jobs.map(serializeJob);
}

export async function getVideoJob(jobId, user) {
  // Video jobs are an internal/admin demonstration workflow, not public resources.
  // Keep the check in the service as well as the route so future callers cannot
  // accidentally bypass the authorization boundary.
  if (!user || user.role !== "ADMIN") {
    throw new HttpError(
      403,
      "You do not have permission to access video jobs.",
    );
  }
  const job = await VideoJob.findOne({ jobId });
  if (!job) throw new HttpError(404, "Video job not found.");
  return serializeJob(job);
}

export async function claimNextVideoJob() {
  const staleBefore = new Date(Date.now() - 15 * 60 * 1000);
  const job = await VideoJob.findOneAndUpdate(
    {
      $or: [
        { status: "QUEUED" },
        { status: "PROCESSING", lockedAt: { $lt: staleBefore } },
      ],
    },
    {
      $set: { status: "PROCESSING", lockedAt: new Date(), progress: 1 },
      $inc: { attempts: 1 },
    },
    { new: true, sort: { createdAt: 1 } },
  ).select("+filePath");
  return job;
}

export async function claimVideoJob(jobId) {
  const staleBefore = new Date(Date.now() - 15 * 60 * 1000);

  const job = await VideoJob.findOneAndUpdate(
    {
      jobId,
      $or: [
        { status: "QUEUED" },
        {
          status: "PROCESSING",
          lockedAt: { $lt: staleBefore },
        },
      ],
    },
    {
      $set: {
        status: "PROCESSING",
        lockedAt: new Date(),
        progress: 1,
        error: null,
      },
      $inc: { attempts: 1 },
    },
    { new: true },
  ).select("+filePath");

  return job;
}

export async function getJobFile(jobId) {
  const job = await VideoJob.findOne({ jobId }).select("+filePath");
  if (!job) throw new HttpError(404, "Video job not found.");
  return { filePath: job.filePath, fileName: job.fileName };
}

export async function updateJobProgress(jobId, progress) {
  const safe = Math.max(1, Math.min(99, Math.round(progress)));
  await VideoJob.updateOne(
    { jobId, status: "PROCESSING" },
    { $set: { progress: safe, lockedAt: new Date() } },
  );
}

export async function completeJob(jobId, payload) {
  const job = await VideoJob.findOne({ jobId });
  if (!job) throw new HttpError(404, "Video job not found.");
  job.status = "COMPLETED";
  job.progress = 100;
  job.completedAt = new Date();
  job.summary = payload.summary;
  job.detections = payload.detections.map(({ evidenceBase64, ...d }) => d);
  await job.save();
  return serializeJob(job);
}

export async function failJob(jobId, message) {
  const job = await VideoJob.findOne({ jobId });
  if (!job) throw new HttpError(404, "Video job not found.");
  job.status = "FAILED";
  job.error = String(message || "Video processing failed.").slice(0, 1000);
  job.lockedAt = null;
  await job.save();
  return serializeJob(job);
}

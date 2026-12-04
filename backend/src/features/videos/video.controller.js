import path from "node:path";
import { open } from "node:fs/promises";
import fs from "node:fs";

import { asyncHandler } from "../../utils/asyncHandler.js";
import { HttpError } from "../../utils/httpError.js";

import { createVideoJob, getVideoJob, listVideoJobs } from "./video.service.js";

async function triggerGitHubWorkflow(jobId) {
  const token = process.env.GITHUB_ACTIONS_TOKEN;
  const repository =
    process.env.GITHUB_REPOSITORY || "sprakhar639/Civic_Connect";
  const workflow = process.env.GITHUB_WORKFLOW || "process-video.yml";
  const branch = process.env.GITHUB_BRANCH || "main";

  if (!token) {
    throw new Error("GITHUB_ACTIONS_TOKEN is not configured.");
  }

  const response = await fetch(
    `https://api.github.com/repos/${repository}/actions/workflows/${workflow}/dispatches`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ref: branch,
        inputs: {
          job_id: jobId,
        },
      }),
      signal: AbortSignal.timeout(15000),
    },
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`GitHub dispatch failed: ${response.status} ${error}`);
  }
}

export const uploadVideo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new HttpError(400, "Select a video file.");
  }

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
    await fs.promises.unlink(req.file.path).catch(() => {});

    throw new HttpError(
      415,
      "The uploaded file does not appear to be a valid MP4, MOV or AVI video.",
    );
  }

  if (typeof req.body.cameraId !== "string" || !req.body.cameraId.trim()) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    throw new HttpError(400, "Select a camera.");
  }

  const video = await createVideoJob(req.file, req.body.cameraId, req.user.id);

  let workerDispatch = "TRIGGERED";

  try {
    await triggerGitHubWorkflow(video.id);
  } catch (error) {
    workerDispatch = "FAILED";
    console.error("GitHub Actions dispatch failed:", error);
  }

  res.status(202).json({
    video,
    workerDispatch,
  });
});

export const videoStatus = asyncHandler(async (req, res) => {
  const video = await getVideoJob(req.params.id, req.user);
  res.json({ video });
});

export const listVideos = asyncHandler(async (req, res) => {
  const videos = await listVideoJobs();
  res.json({ videos });
});

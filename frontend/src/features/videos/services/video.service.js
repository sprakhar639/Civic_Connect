import api from "../../../services/api";
import { formatBytes } from "../../../shared/utils/format";

export const ACCEPTED_VIDEO_TYPES = {
  "video/mp4": ".mp4",
  "video/x-msvideo": ".avi",
  "video/avi": ".avi",
  "video/quicktime": ".mov",
};
export const ACCEPTED_EXTENSIONS = [".mp4", ".avi", ".mov"];
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

export function validateVideo(file) {
  const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
  if (!ACCEPTED_EXTENSIONS.includes(extension)) {
    return `“${file.name}” isn't a supported format. Upload ${ACCEPTED_EXTENSIONS.join(", ").toUpperCase()} files.`;
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_VIDEO_BYTES)}.`;
  }
  if (file.size === 0) return "That file is empty.";
  return null;
}

export async function uploadVideo(
  { file, cameraId },
  { onUploadProgress, signal } = {},
) {
  const form = new FormData();
  form.append("video", file);
  form.append("cameraId", cameraId);
  const { data } = await api.post("/api/videos/upload", form, {
    onUploadProgress,
    signal,
    timeout: 0,
  });
  return data.video;
}

export async function getVideoStatus(id) {
  const { data } = await api.get(
    `/api/videos/${encodeURIComponent(id)}/status`,
  );
  return data.video;
}

export async function getVideoJobs() {
  const { data } = await api.get("/api/videos");
  return data.videos ?? [];
}

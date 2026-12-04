import Incident from "./incident.model.js";
import Camera from "../cameras/camera.model.js";
import { uploadEvidence } from "../../utils/cloudinary.js";
import { HttpError } from "../../utils/httpError.js";

export function serializeIncident(doc) {
  const value = doc.toObject ? doc.toObject() : doc;

  let imageUrl = null;

  if (value.imageUrl) {
    imageUrl = value.imageUrl.startsWith("http")
      ? value.imageUrl
      : `${(
          process.env.PUBLIC_API_URL ||
          `http://localhost:${process.env.PORT || 5000}`
        ).replace(/\/$/, "")}${value.imageUrl}`;
  }

  return {
    id: value.incidentId,
    type: value.type,
    status: value.status,
    confidence: value.confidence,
    location: value.location,
    camera: {
      id: value.camera.id,
      name: value.camera.name,
      source: value.camera.source,
    },
    detectedAt: value.detectedAt,
    updatedAt: value.updatedAt,
    imageUrl,
    history: value.history || [],
  };
}

export async function listIncidents({ publicOnly = false } = {}) {
  const query = publicOnly ? { status: { $ne: "REJECTED" } } : {};

  const docs = await Incident.find(query)
    .sort({ detectedAt: -1 })
    .limit(500)
    .lean();

  return docs.map((doc) => serializeIncident(doc));
}

export async function getIncidentById(id, { publicOnly = false } = {}) {
  const query = { incidentId: id };

  if (publicOnly) {
    query.status = { $ne: "REJECTED" };
  }

  const doc = await Incident.findOne(query);

  if (!doc) {
    throw new HttpError(404, "Incident not found.");
  }

  return serializeIncident(doc);
}

const allowedTransitions = {
  PENDING: ["VERIFIED", "REJECTED"],
  VERIFIED: ["RESOLVED", "REJECTED"],
  RESOLVED: [],
  REJECTED: [],
};

export async function changeIncidentStatus(id, status, note, actor) {
  const doc = await Incident.findOne({ incidentId: id });

  if (!doc) {
    throw new HttpError(404, "Incident not found.");
  }

  if (!allowedTransitions[doc.status]?.includes(status)) {
    throw new HttpError(
      409,
      `Cannot change incident from ${doc.status} to ${status}.`,
    );
  }

  doc.status = status;

  doc.history.push({
    status,
    at: new Date(),
    by: actor.name,
    note: note || "",
  });

  await doc.save();

  return serializeIncident(doc);
}

export async function createIncidentFromDetection({
  cameraId,
  videoJobId,
  detection,
}) {
  const camera = await Camera.findOne({
    cameraId,
    active: true,
  });

  if (!camera) {
    throw new HttpError(404, "Camera for detection was not found.");
  }

  const incidentId = `INC-${Date.now()
    .toString(36)
    .toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  let imageUrl = null;

  if (detection.evidenceBase64) {
    const buffer = Buffer.from(detection.evidenceBase64, "base64");

    if (buffer.length > 2 * 1024 * 1024) {
      throw new HttpError(413, "Evidence image is too large.");
    }

    if (!buffer.length) {
      throw new HttpError(400, "Evidence image is empty.");
    }

    const result = await uploadEvidence(buffer, incidentId);

    if (!result?.secure_url) {
      throw new Error("Cloudinary did not return an evidence image URL.");
    }

    imageUrl = result.secure_url;
  }

  const doc = await Incident.create({
    incidentId,
    type: detection.type,
    status: "PENDING",
    confidence: detection.confidence,
    location: camera.location,
    camera: {
      cameraRef: camera._id,
      id: camera.cameraId,
      name: camera.name,
      source: camera.source,
    },
    videoJobId,
    trackKey: detection.trackKey,
    detectedAt: detection.detectedAt
      ? new Date(detection.detectedAt)
      : new Date(),
    imageUrl,
    history: [
      {
        status: "PENDING",
        at: new Date(),
        by: "CivicConnect AI",
        note: "Detected in recorded camera footage.",
      },
    ],
  });

  return serializeIncident(doc);
}

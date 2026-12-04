import Camera from "./camera.model.js";
import Incident from "../incidents/incident.model.js";
import { HttpError } from "../../utils/httpError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

function serializeCamera(doc) {
  return {
    id: doc.cameraId,
    name: doc.name,
    location: doc.location,
    source: doc.source,
    status: doc.status,
    lastSeenAt: doc.lastSeenAt,
    createdAt: doc.createdAt,
  };
}

export const listCameras = asyncHandler(async (req, res) => {
  const docs = await Camera.find({ active: true }).sort({
    createdAt: -1,
  });

  res.json({
    cameras: docs.map(serializeCamera),
  });
});

export const createCamera = asyncHandler(async (req, res) => {
  const { id, name, location, source, status } = req.body;

  const cameraId = (
    id || `CAM-${Date.now().toString(36).toUpperCase()}`
  ).toUpperCase();

  const doc = await Camera.create({
    cameraId,
    name,
    location,
    source,
    status,
  });

  res.status(201).json({
    camera: serializeCamera(doc),
  });
});

export const updateCamera = asyncHandler(async (req, res) => {
  const { name, location, source } = req.body;

  const updates = {};

  if (name !== undefined) updates.name = name;
  if (location !== undefined) updates.location = location;
  if (source !== undefined) updates.source = source;

  const doc = await Camera.findOneAndUpdate(
    {
      cameraId: req.params.id,
      active: true,
    },
    {
      $set: updates,
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!doc) {
    throw new HttpError(404, "Camera not found.");
  }

  res.json({
    camera: serializeCamera(doc),
  });
});

export const deleteCamera = asyncHandler(async (req, res) => {
  const doc = await Camera.findOneAndUpdate(
    {
      cameraId: req.params.id,
      active: true,
    },
    {
      $set: {
        active: false,
        status: "OFFLINE",
      },
    },
    {
      new: true,
    },
  );

  if (!doc) {
    throw new HttpError(404, "Camera not found.");
  }

  // Preserve incident snapshots while removing the camera reference.
  await Incident.updateMany(
    { "camera.cameraRef": doc._id },
    { $unset: { "camera.cameraRef": 1 } },
  );

  res.status(204).send();
});

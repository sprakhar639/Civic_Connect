import {
  listIncidents,
  getIncidentById,
  changeIncidentStatus,
} from "./incident.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const getIncidents = asyncHandler(async (req, res) => {
  const incidents = await listIncidents({
    publicOnly: req.query.public === "true" || !req.user,
  });
  res.json({ incidents });
});

export const getIncident = asyncHandler(async (req, res) => {
  const incident = await getIncidentById(req.params.id, {
    publicOnly: !req.user,
  });
  res.json({ incident });
});

export const updateIncidentStatus = asyncHandler(async (req, res) => {
  const incident = await changeIncidentStatus(
    req.params.id,
    req.body.status,
    req.body.note,
    req.user,
  );
  res.json({ incident });
});

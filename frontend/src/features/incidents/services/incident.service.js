import { PUBLIC_STATUSES } from "../../../config/domain";
import { USE_MOCKS } from "../../../config/env";
import api from "../../../services/api";
import * as mock from "../../../services/mock/mockServer";

// Incident shape:
// { id, type: POTHOLE|GARBAGE, status: PENDING|VERIFIED|RESOLVED|REJECTED,
//   confidence: 0..1, location: { address, area, lat, lng },
//   camera: { id, name, source }, detectedAt, updatedAt, imageUrl,
//   history: [{ status, at, by, note }] }

// GET /api/incidents -> { incidents }
export async function getIncidents() {
  const { incidents } = USE_MOCKS
    ? await mock.incidents.list()
    : (await api.get("/api/incidents")).data;
  return incidents;
}

// The public portal never shows rejected detections. Filtered client-side
// until the backend offers a public listing (see docs/API_CONTRACT.md).
export async function getPublicIncidents() {
  const incidents = await getIncidents();
  return incidents.filter((incident) =>
    PUBLIC_STATUSES.includes(incident.status),
  );
}

// GET /api/incidents/:id -> { incident }
export async function getIncident(id) {
  const { incident } = USE_MOCKS
    ? await mock.incidents.get(id)
    : (await api.get(`/api/incidents/${id}`)).data;
  return incident;
}

export async function getPublicIncident(id) {
  const incident = await getIncident(id);
  return PUBLIC_STATUSES.includes(incident.status) ? incident : null;
}

// PATCH /api/incidents/:id/status { status, note } -> { incident }
export async function updateIncidentStatus(id, status, note) {
  const body = { status, note };
  const { incident } = USE_MOCKS
    ? await mock.incidents.updateStatus(id, body)
    : (await api.patch(`/api/incidents/${id}/status`, body)).data;
  return incident;
}

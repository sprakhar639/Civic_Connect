import api from "../../../services/api";

export async function getIncidents() {
  const { data } = await api.get("/api/incidents");
  return data.incidents ?? [];
}

export async function getPublicIncidents() {
  const { data } = await api.get("/api/incidents", {
    params: { public: true },
  });
  return data.incidents ?? [];
}

export async function getIncident(id) {
  const { data } = await api.get(`/api/incidents/${encodeURIComponent(id)}`);
  return data.incident;
}

export async function getPublicIncident(id) {
  try {
    const { data } = await api.get(`/api/incidents/${encodeURIComponent(id)}`);
    return data.incident;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export async function updateIncidentStatus(id, status, note) {
  const { data } = await api.patch(
    `/api/incidents/${encodeURIComponent(id)}/status`,
    { status, note },
  );
  return data.incident;
}

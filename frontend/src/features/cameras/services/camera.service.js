import api from "../../../services/api";

export async function getCameras() {
  const { data } = await api.get("/api/cameras");
  return data.cameras ?? [];
}

export async function createCamera(input) {
  const { data } = await api.post("/api/cameras", input);
  return data.camera;
}

export async function updateCamera(id, changes) {
  const { data } = await api.patch(
    `/api/cameras/${encodeURIComponent(id)}`,
    changes,
  );
  return data.camera;
}

export async function deleteCamera(id) {
  await api.delete(`/api/cameras/${encodeURIComponent(id)}`);
}

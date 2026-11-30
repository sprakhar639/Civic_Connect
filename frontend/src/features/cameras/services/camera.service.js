import { USE_MOCKS } from "../../../config/env";
import api from "../../../services/api";
import * as mock from "../../../services/mock/mockServer";

// Camera shape:
// { id, name, location: { address, area, lat, lng }, status: ONLINE|OFFLINE,
//   source: SIMULATED|CCTV, lastSeenAt, createdAt }

// GET /api/cameras -> { cameras }
export async function getCameras() {
  const { cameras } = USE_MOCKS
    ? await mock.cameras.list()
    : (await api.get("/api/cameras")).data;
  return cameras;
}

// POST /api/cameras -> { camera }
export async function createCamera(input) {
  const { camera } = USE_MOCKS
    ? await mock.cameras.create(input)
    : (await api.post("/api/cameras", input)).data;
  return camera;
}

// PATCH /api/cameras/:id -> { camera }
export async function updateCamera(id, changes) {
  const { camera } = USE_MOCKS
    ? await mock.cameras.update(id, changes)
    : (await api.patch(`/api/cameras/${id}`, changes)).data;
  return camera;
}

// DELETE /api/cameras/:id
export async function deleteCamera(id) {
  if (USE_MOCKS) return mock.cameras.remove(id);
  await api.delete(`/api/cameras/${id}`);
}

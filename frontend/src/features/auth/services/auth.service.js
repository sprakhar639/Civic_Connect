import { USE_MOCKS } from "../../../config/env";
import api from "../../../services/api";
import * as mock from "../../../services/mock/mockServer";

// POST /api/auth/login -> { token, user: { id, name, email, role } }
export async function login(credentials) {
  if (USE_MOCKS) return mock.auth.login(credentials);
  const { data } = await api.post("/api/auth/login", credentials);
  return data;
}

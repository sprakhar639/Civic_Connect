import api from "../../../services/api";

// POST /api/auth/login -> { token, user }
export async function login(credentials) {
  const { data } = await api.post("/api/auth/login", credentials);
  return data;
}

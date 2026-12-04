import api from "../../../services/api";

// POST /api/auth/login -> { token, user }
export async function login(credentials) {
  const { data } = await api.post("/api/auth/login", credentials);
  return data;
}

// Server-side revocation invalidates all access tokens for the current account.
export async function logout() {
  const { data } = await api.post("/api/auth/logout");
  return data;
}

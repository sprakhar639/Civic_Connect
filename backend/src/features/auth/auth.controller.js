import { loginUser, revokeUserSessions } from "./auth.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  res.status(200).json(result);
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({ user: req.user });
});

export const logout = asyncHandler(async (req, res) => {
  await revokeUserSessions(req.user.id);
  res.status(200).json({ message: "All sessions have been revoked. Please sign in again." });
});

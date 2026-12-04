import { verifyAccessToken } from "../utils/jwt.js";
import User from "../features/auth/user.model.js";
import { HttpError } from "../utils/httpError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.get("authorization") || "";
  if (!/^Bearer\s+/i.test(header))
    throw new HttpError(401, "Authentication required.");

  let payload;
  try {
    payload = verifyAccessToken(header.slice(7).trim());
  } catch {
    throw new HttpError(401, "Invalid or expired authentication token.");
  }

  const user = await User.findById(payload.sub).select(
    "_id name email role active tokenVersion",
  );
  if (!user || !user.active)
    throw new HttpError(401, "This account is unavailable.");
  // Incrementing tokenVersion revokes every previously issued access token.
  if ((payload.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
    throw new HttpError(401, "This session has been revoked. Please sign in again.");
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
  next();
});

export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(new HttpError(401, "Authentication required."));
    if (!roles.includes(req.user.role))
      return next(
        new HttpError(
          403,
          "You do not have permission to perform this action.",
        ),
      );
    next();
  };

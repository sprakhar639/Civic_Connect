import crypto from "node:crypto";
import { HttpError } from "../utils/httpError.js";

export function authenticateInternal(req, res, next) {
  const expected = process.env.INTERNAL_API_KEY || "";
  const provided = req.get("x-internal-api-key") || "";
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  if (!expected || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new HttpError(401, "Internal service authentication failed."));
  }
  next();
}

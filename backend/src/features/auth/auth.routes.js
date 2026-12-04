import { Router } from "express";
import rateLimit from "express-rate-limit";
import { login, me, logout } from "./auth.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { loginSchema } from "../../shared/validators/schemas.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many login attempts. Try again later." },
});

router.post("/login", loginLimiter, validate(loginSchema), login);
router.get("/me", authenticate, me);
router.post("/logout", authenticate, logout);
export default router;

import { Router } from "express";
import {
  getIncidents,
  getIncident,
  updateIncidentStatus,
} from "./incident.controller.js";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { statusSchema } from "../../shared/validators/schemas.js";

const router = Router();

// Public GETs; rejected detections are automatically hidden from unauthenticated visitors.
router.get(
  "/",
  (req, res, next) => {
    if (req.get("authorization")) return authenticate(req, res, next);
    next();
  },
  getIncidents,
);

router.get(
  "/:id",
  (req, res, next) => {
    if (req.get("authorization")) return authenticate(req, res, next);
    next();
  },
  getIncident,
);

router.patch(
  "/:id/status",
  authenticate,
  authorize("ADMIN", "OPERATOR"),
  validate(statusSchema),
  updateIncidentStatus,
);
export default router;

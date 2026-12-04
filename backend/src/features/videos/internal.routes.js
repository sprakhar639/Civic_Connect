import { Router } from "express";
import { authenticateInternal } from "../../middleware/internalAuth.middleware.js";
import {
  nextJob,
  claimSpecificJob,
  downloadJobFile,
  progressJob,
  resultJob,
  failVideoJob,
} from "./internal.controller.js";
import { validate } from "../../middleware/validate.middleware.js";
import { z } from "zod";
import { internalResultSchema } from "../../shared/validators/schemas.js";

const router = Router();
router.use(authenticateInternal);
router.get("/video-jobs/next", nextJob);
router.get("/video-jobs/:id/file", downloadJobFile);
router.patch(
  "/video-jobs/:id/progress",
  validate(z.object({ progress: z.number().min(0).max(100) })),
  progressJob,
);
router.post(
  "/video-jobs/:id/result",
  validate(internalResultSchema),
  resultJob,
);
router.post("/video-jobs/:id/claim", claimSpecificJob);
router.post(
  "/video-jobs/:id/fail",
  validate(z.object({ error: z.string().max(1000) })),
  failVideoJob,
);
export default router;

import { Router } from "express";
import {
  listCameras,
  createCamera,
  updateCamera,
  deleteCamera,
} from "./camera.controller.js";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  cameraCreateSchema,
  cameraUpdateSchema,
} from "../../shared/validators/schemas.js";

const router = Router();
router.use(authenticate, authorize("ADMIN"));
router.get("/", listCameras);
router.post(
  "/",
  authorize("ADMIN"),
  validate(cameraCreateSchema),
  createCamera,
);
router.patch(
  "/:id",
  authorize("ADMIN"),
  validate(cameraUpdateSchema),
  updateCamera,
);
router.delete("/:id", authorize("ADMIN"), deleteCamera);
export default router;

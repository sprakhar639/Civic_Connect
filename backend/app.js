import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "node:path";
import authRoutes from "./src/features/auth/auth.routes.js";
import cameraRoutes from "./src/features/cameras/camera.routes.js";
import incidentRoutes from "./src/features/incidents/incident.routes.js";
import videoRoutes from "./src/features/videos/video.routes.js";
import internalRoutes from "./src/features/videos/internal.routes.js";
import {
  notFound,
  errorMiddleware,
} from "./src/middleware/error.middleware.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((v) => v.trim());
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin))
        return callback(null, true);
      return callback(new Error("Origin is not allowed by CORS."));
    },
    credentials: false,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Internal-Api-Key"],
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
if (process.env.NODE_ENV !== "test") app.use(morgan("combined"));

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", service: "civicconnect-api" }),
);

app.use(
  "/uploads/evidence",
  express.static(
    path.resolve(process.env.UPLOAD_DIR || "uploads", "evidence"),
    {
      dotfiles: "deny",
      index: false,
      maxAge: "1h",
    },
  ),
);
app.use("/api/auth", authRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/cameras", cameraRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/internal", internalRoutes);

app.use(notFound);
app.use(errorMiddleware);

export default app;

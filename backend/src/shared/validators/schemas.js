import { z } from "zod";

const location = z
  .object({
    address: z.string().trim().min(3).max(250),
    area: z.string().trim().min(2).max(120),
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(200),
  })
  .strict();

export const cameraCreateSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{3,40}$/)
      .optional(),

    name: z.string().trim().min(2).max(120),

    location,

    source: z.enum(["SIMULATED", "CCTV"]).default("SIMULATED"),

    status: z.enum(["ONLINE", "OFFLINE"]).default("OFFLINE"),
  })
  .strict();

export const cameraUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),

    location: location.optional(),

    source: z.enum(["SIMULATED", "CCTV"]).optional(),
  })
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Provide at least one field to update.",
  );

export const statusSchema = z
  .object({
    status: z.enum(["VERIFIED", "RESOLVED", "REJECTED"]),
    note: z.string().trim().max(1000).optional().default(""),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.status === "REJECTED" && value.note.length < 3) {
      ctx.addIssue({
        code: "custom",
        path: ["note"],
        message: "A rejection reason is required.",
      });
    }
  });

export const internalDetectionSchema = z
  .object({
    type: z.enum(["POTHOLE", "GARBAGE"]),
    confidence: z.number().min(0).max(1),
    trackKey: z.string().min(1).max(100),
    detectedAt: z.string().datetime().optional(),
    frameTime: z.string().max(30).optional(),
    evidenceBase64: z.string().max(300_000).optional(),
  })
  .strict();

export const internalResultSchema = z
  .object({
    summary: z
      .object({
        potholes: z.number().int().min(0).max(10000),
        garbage: z.number().int().min(0).max(10000),
        framesAnalyzed: z.number().int().min(0).max(10000000),
        durationSeconds: z.number().min(0).max(86400),
      })
      .strict(),

    detections: z.array(internalDetectionSchema).max(20),
  })
  .strict();

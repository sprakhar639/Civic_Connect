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

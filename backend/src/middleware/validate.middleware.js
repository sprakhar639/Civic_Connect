import { HttpError } from "../utils/httpError.js";

export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(
        new HttpError(400, "Please check the submitted information.", errors),
      );
    }
    req[source] = result.data;
    next();
  };

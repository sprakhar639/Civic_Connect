export function notFound(req, res, next) {
  res
    .status(404)
    .json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorMiddleware(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.statusCode || 500;
  let message = err.message || "Internal server error.";

  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(", ");
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "value";
    message = `${field} already exists.`;
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid identifier.";
  } else if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Video exceeds the upload size limit."
        : "Invalid file upload.";
  }

  if (status >= 500) {
    console.error(err);
    message =
      process.env.NODE_ENV === "production"
        ? "Internal server error."
        : message;
  }

  return res
    .status(status)
    .json({ message, ...(err.details ? { errors: err.details } : {}) });
}

import { AppError } from "../utils/http.js";

export function notFound(_req, _res, next) {
  next(new AppError(404, "The requested resource was not found", "NOT_FOUND"));
}

export function errorHandler(error, _req, res, _next) {
  if (error?.name === "MulterError") {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({ error: status === 413 ? "Images must be 8 MB or smaller" : "Image upload limits were exceeded", code: error.code });
  }
  if (error?.name === "ValidationError") {
    return res.status(400).json({ error: "Validation failed", code: "VALIDATION_ERROR" });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ error: "A record with these details already exists", code: "DUPLICATE_RECORD" });
  }
  if (error?.name === "CastError") {
    return res.status(400).json({ error: "Invalid resource identifier", code: "INVALID_ID" });
  }
  const status = error instanceof AppError ? error.status : 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: status >= 500 ? "An unexpected server error occurred" : error.message,
    code: error.code || "INTERNAL_ERROR"
  });
}

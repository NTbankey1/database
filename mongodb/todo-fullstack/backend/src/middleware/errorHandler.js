export function notFound(req, res, next) {
  res.status(404).json({ message: "Route not found" });
}

export function errorHandler(err, req, res, next) {
  let status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err?.message || "Internal Server Error";

  // Mongoose bad ObjectId or validation
  if (err?.name === "CastError" && err?.kind === "ObjectId") {
    status = 400;
    message = "Invalid resource id";
  }
  if (err?.name === "ValidationError") {
    status = 400;
    message = err.message;
  }

  res.status(status).json({ message });
}

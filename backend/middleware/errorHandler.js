function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function globalErrorHandler(err, req, res, next) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join("; "),
      errors: messages,
    });
  }

  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldName = duplicateFields[0] || "field";
    const message =
      fieldName === "email"
        ? "Email is already registered."
        : `Duplicate value for ${fieldName}.`;
    return res.status(409).json({
      success: false,
      message,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || "identifier"} format.`,
    });
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Authentication token is invalid or expired.",
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500
      ? "An unexpected internal server error occurred."
      : err.message || "Request failed.";

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  notFoundHandler,
  globalErrorHandler,
};

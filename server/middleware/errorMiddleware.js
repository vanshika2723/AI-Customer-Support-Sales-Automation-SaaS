
const multer = require("multer");

const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";

  // Multer file upload errors
  if (err instanceof multer.MulterError) {
    statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    const multerMessages = {
      LIMIT_FILE_SIZE: "File size must not exceed 5 MB.",
      LIMIT_FILE_COUNT: "Only one file can be uploaded at a time.",
      LIMIT_UNEXPECTED_FILE: "Unexpected file field. Use the field name 'file'.",
    };

    message = multerMessages[err.code] || err.message;
  }

  // Invalid file type
  if (err.message === "Invalid file type." ||
      err.message === "Only PDF and TXT files are allowed.") {
    statusCode = 400;
    message = err.message;
  }

  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource ID";
  }

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
  }

  if (err.code === 11000) {
    statusCode = 409;
    message = "A record with this information already exists";
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    message = "Invalid JSON request body";
  }

  if (statusCode < 400 || statusCode > 599) {
    statusCode = 500;
  }

  console.error("API Error:", {
    message: err.message,
    code: err.code,
    path: req.originalUrl,
    method: req.method,
    statusCode,
  });

  const responseMessage =
    statusCode >= 500 && process.env.NODE_ENV === "production"
      ? "Internal Server Error"
      : message;

  return res.status(statusCode).json({
    success: false,
    message: responseMessage,
    ...(process.env.NODE_ENV !== "production" && {
      stack: err.stack,
    }),
  });
};

module.exports = {
  notFound,
  errorHandler,
};

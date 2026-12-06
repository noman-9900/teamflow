const logger = require("../config/logger");

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error";

  if (err.code === "P2002") {
    statusCode = 409;
    message = "This record already exists";
  }

  if (err.code === "P2025") {
    statusCode = 404;
    message = "Record not found";
  }

  if (statusCode === 500) {
    logger.error("Unhandled request error", { message: err.message, path: req.originalUrl, method: req.method });
    message = "Internal server error";
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
    },
  });
};

module.exports = errorHandler;
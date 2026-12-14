const fs = require('fs');
const path = require('path');
const ApiError = require('../utils/ApiError');

// Anchored to this file so writes and reads agree regardless of process.cwd().
// logController.js uses the same pattern — the two must match.
const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'error.log');

// Return not-found JSON for routes outside the API.
exports.notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    data: {},
  });
};

// Map application and Mongoose errors to JSON responses.
exports.errorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = 'Server error';

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(', ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${field}`;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  const payload = {
    success: false,
    message,
    data: {},
  };

  if (process.env.NODE_ENV !== 'production') {
    payload.stack = err.stack;
  }

  // Fire-and-forget log write. req.path excludes the query string so ids
  // in query params are not written to the log file.
  const logError = async () => {
    try {
      await fs.promises.mkdir(LOG_DIR, { recursive: true });
      await fs.promises.appendFile(
        LOG_FILE,
        `${new Date().toISOString()} ${req.method} ${req.path} ${statusCode} ${
          err.stack || err.message
        }\n`
      );
    } catch {
      // Logging failure must never affect the API response.
    }
  };
  logError();

  res.status(statusCode).json(payload);
};
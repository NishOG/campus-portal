const fs = require('node:fs/promises');
const path = require('node:path');
const ApiError = require('../utils/ApiError');

const logError = async (error, req) => {
  const logDirectory = path.join(__dirname, '..', 'logs');
  await fs.mkdir(logDirectory, { recursive: true });
  await fs.appendFile(
    path.join(logDirectory, 'error.log'),
    `${new Date().toISOString()} ${req.method} ${req.originalUrl}\n${error.stack || error}\n\n`
  );
};

const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    data: {},
  });
};

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const isSqliteError =
    error.code === 'ERR_SQLITE_ERROR' ||
    (typeof error.code === 'string' && error.code.startsWith('SQLITE_CONSTRAINT'));
  const isDuplicateRecord =
    isSqliteError && /(?:UNIQUE|PRIMARY KEY) constraint failed/.test(error.message);
  const isInvalidConstraint =
    isSqliteError &&
    /(?:CHECK|FOREIGN KEY|NOT NULL) constraint failed/.test(error.message);
  let statusCode = 500;
  if (error instanceof ApiError) {
    statusCode = error.statusCode;
  } else if (isDuplicateRecord) {
    statusCode = 409;
  } else if (isInvalidConstraint || error.type === 'entity.parse.failed') {
    statusCode = 400;
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
  }

  if (statusCode >= 500) {
    logError(error, req).catch((loggingError) => {
      console.error(`Failed to write error log: ${loggingError.message}`);
    });
  }

  let message = error.message;
  if (error.type === 'entity.parse.failed') {
    message = 'Invalid JSON request body';
  } else if (isDuplicateRecord) {
    message = 'A record with these details already exists';
  } else if (isInvalidConstraint) {
    message = 'Request violates a data constraint';
  } else if (statusCode === 500) {
    message = 'Server error';
  }

  return res.status(statusCode).json({
    success: false,
    message,
    data: {},
  });
};

module.exports = { errorHandler, notFound };

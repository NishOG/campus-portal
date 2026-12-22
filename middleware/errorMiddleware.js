const fs = require('fs/promises');
const path = require('path');

const logDirectory = path.join(__dirname, '..', 'logs');
const errorLogPath = path.join(logDirectory, 'error.log');

const logError = async (error, req) => {
  await fs.mkdir(logDirectory, { recursive: true });
  const entry = [
    `${new Date().toISOString()} ${req.method} ${req.originalUrl}`,
    error.stack || error.message || String(error),
    '',
  ].join('\n');

  await fs.appendFile(errorLogPath, `${entry}\n`);
};

const notFound = (req, res) => {
  return res.status(404).json({
    success: false,
    message: 'Route not found',
    data: {},
  });
};

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode || 500;
  let message = error.message || 'Server error';

  const errorCode = error.code || '';
  const isSqliteError =
    errorCode === 'ERR_SQLITE_ERROR' ||
    (typeof errorCode === 'string' && errorCode.startsWith('SQLITE_CONSTRAINT'));

  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON request body';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  } else if (
    isSqliteError &&
    (errorCode === 'SQLITE_CONSTRAINT_UNIQUE' ||
      errorCode === 'SQLITE_CONSTRAINT' ||
      /UNIQUE|PRIMARY KEY constraint failed/.test(message))
  ) {
    statusCode = 409;
    message = 'An account with this email already exists';
  } else if (isSqliteError && /CHECK|FOREIGN KEY|NOT NULL constraint failed/.test(message)) {
    statusCode = 400;
    message = 'Request violates a data constraint';
  } else if (statusCode >= 500) {
    statusCode = 500;
    message = 'Server error';
  }

  if (statusCode >= 500) {
    logError(error, req).catch((loggingError) => {
      console.error(`Failed to write error log: ${loggingError.message}`);
    });
  }

  return res.status(statusCode).json({
    success: false,
    message,
    data: {},
  });
};

module.exports = { notFound, errorHandler };
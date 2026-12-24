const express = require('express');
const apiRoutes = require('./routes');
const { errorHandler, notFound } = require('./middleware/errorMiddleware');
const requestLogger = require('./middleware/requestLogger');

const app = express();

// Configure parsers for JSON and URL-encoded request bodies.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Log incoming API requests before routing them.
app.use(requestLogger);

// Mount all application routes beneath the shared /api prefix.
app.use('/api', apiRoutes);

// Handle unknown routes and pass application errors to the response handler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;

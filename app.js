const express = require('express');
const apiRoutes = require('./routes');
const { errorHandler, notFound } = require('./middleware/errorMiddleware');
const requestLogger = require('./middleware/requestLogger');

const app = express();

// Configure parsers for JSON and URL-encoded request bodies.
app.use(express.json({ limit: '1mb' })); // Request bodies at 1MB or under than that anything larger is rejected with a 413 error : CONTENT TOO LARGE

app.use(express.urlencoded({ extended: true })); // This will pass form encoded bodies And allow nested objects

// Log incoming API requests before routing them.
app.use(requestLogger);

// Mount all application routes beneath the shared /api prefix.
app.use('/api', apiRoutes);

// Handle unknown routes and pass application errors to the response handler. Unknown routes Proceed to a 404 error And error handler handles the rest of the errors.
app.use(notFound);
app.use(errorHandler);

module.exports = app;

// app.js: express.json(1mb) + urlencoded -> requestLogger -> /api routes -> notFound -> errorHandler.
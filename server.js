require('dotenv').config();

// Fail fast if required environment variables are missing. Runs before any
// module that reads process.env, so the error is clear and immediate.
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET'];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  console.error('Check your .env file — see .env.example for required keys.');
  process.exit(1);
}

const express = require('express');
const connectDB = require('./config/db');
const loggerMiddleware = require('./middleware/loggerMiddleware');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Body parsing first — controllers read req.body.
// The 2mb limit is the size guard for base64 ID-proof uploads.
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logger — captures every request including 404s and errors.
app.use(loggerMiddleware);

// All API routes under /api.
app.use('/api', routes);

// 404 for unmatched routes — before errorHandler.
app.use(notFound);

// Central error handler — must be the last middleware.
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
};

startServer().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
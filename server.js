require('dotenv').config();

const app = require('./app');
const { closeDatabase, initializeDatabase } = require('./config/db');

if (!process.env.JWT_SECRET) {
  console.error('Missing required environment variables: JWT_SECRET');
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters long.');
  process.exit(1);
}

const startServer = async () => {
  await initializeDatabase();

  const port = Number(process.env.PORT) || 5000;
  const server = app.listen(port, () => {
    console.log(`Campus Placement Portal API listening on port ${port}`);
  });

  const shutdown = () => {
    server.close(() => {
      closeDatabase();
      process.exit(0);
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
};

startServer().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  closeDatabase();
  process.exit(1);
});
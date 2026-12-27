const fs = require('node:fs/promises');
const path = require('node:path');
const Database = require('better-sqlite3');

const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
const defaultDatabasePath = path.join(
  __dirname,
  '..',
  'data',
  'campus-placement.sqlite'
);

let database;

const initializeDatabase = async () => {
  if (database) return database;

  const databasePath = process.env.SQLITE_DB_PATH || defaultDatabasePath;

  const schema = await fs.readFile(schemaPath, 'utf8');
  if (databasePath !== ':memory:') {
    await fs.mkdir(path.dirname(path.resolve(databasePath)), { recursive: true });
  }

  const connection = new Database(databasePath);
  try {
    connection.exec('PRAGMA foreign_keys = ON');
    connection.exec(schema);
  } catch (error) {
    connection.close();
    throw error;
  }
  database = connection;
  return database;
};

const getDatabase = () => {
  if (!database) {
    throw new Error('Database has not been initialized');
  }
  return database;
};

const closeDatabase = () => {
  if (!database) return;
  database.close();
  database = undefined;
};

module.exports = { closeDatabase, getDatabase, initializeDatabase };

// config/db.js: inherits process.env -> mkdir parent dir if not :memory: -> PRAGMA foreign_keys = ON + schema.sql -> getDatabase() guards -> closeDatabase() resets cache.
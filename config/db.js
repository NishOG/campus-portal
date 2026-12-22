const fs = require('fs/promises');
const path = require('path');
const Database = require('better-sqlite3');

const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
const defaultDbPath = path.join(__dirname, '..', 'data', 'campus-placement.sqlite');

let db;

const initializeDatabase = async () => {
  if (db) {
    return db;
  }

  const dbPath = process.env.SQLITE_DB_PATH || defaultDbPath;
  const schema = await fs.readFile(schemaPath, 'utf8');

  if (dbPath !== ':memory:') {
    await fs.mkdir(path.dirname(path.resolve(dbPath)), { recursive: true });
  }

  const connection = new Database(dbPath);

  try {
    connection.exec('PRAGMA foreign_keys = ON');
    connection.exec(schema);
    db = connection;
    return db;
  } catch (error) {
    connection.close();
    throw error;
  }
};

const getDatabase = () => {
  if (!db) {
    throw new Error('Database is not initialized yet');
  }
  return db;
};

const closeDatabase = () => {
  if (!db) {
    return;
  }
  db.close();
  db = undefined;
};

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase,
};
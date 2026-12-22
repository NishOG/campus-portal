require('dotenv').config();

const bcrypt = require('bcryptjs');
const { closeDatabase, getDatabase, initializeDatabase } = require('../config/db');

const seedPlacementOfficer = async () => {
  const name = process.env.PLACEMENT_OFFICER_NAME;
  const email = process.env.PLACEMENT_OFFICER_EMAIL;
  const password = process.env.PLACEMENT_OFFICER_PASSWORD;

  if (!process.env.JWT_SECRET || !name || !email || !password) {
    throw new Error('Missing required environment variables in .env');
  }

  await initializeDatabase();
  const db = getDatabase();
  const cleanEmail = email.trim().toLowerCase();

  const existing = db.prepare('SELECT id, role FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    if (existing.role !== 'placement_officer') {
      throw new Error('Email already belongs to another role');
    }
    console.log('Placement officer account already exists');
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run(name.trim(), cleanEmail, passwordHash, 'placement_officer');

  console.log('Placement officer account created');
};

const runSeed = async () => {
  try {
    await seedPlacementOfficer();
  } catch (error) {
    console.error(`Placement officer seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
};

runSeed();
require('dotenv').config();

const bcrypt = require('bcryptjs');
const { closeDatabase, getDatabase, initializeDatabase } = require('../config/db.js');

const seedPlacementOfficer = async () => {
  const required = [
    'JWT_SECRET',
    'PLACEMENT_OFFICER_NAME',
    'PLACEMENT_OFFICER_EMAIL',
    'PLACEMENT_OFFICER_PASSWORD',
  ];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  if (process.env.PLACEMENT_OFFICER_PASSWORD.length < 12) {
    throw new Error('PLACEMENT_OFFICER_PASSWORD must contain at least 12 characters');
  }

  await initializeDatabase();

  const db = getDatabase();

  const email = process.env.PLACEMENT_OFFICER_EMAIL.trim().toLowerCase();

  const existing = db.prepare('SELECT id, role FROM users WHERE email = ?').get(email);
  if (existing) {
    if (existing.role !== 'placement_officer') {
      throw new Error('Configured placement officer email belongs to another role');
    }
    console.log('Placement officer account already exists');
    return;
  }

  const passwordHash = await bcrypt.hash(process.env.PLACEMENT_OFFICER_PASSWORD, 12);
  db.prepare(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES (?, ?, ?, 'placement_officer')`
  ).run(process.env.PLACEMENT_OFFICER_NAME.trim(), email, passwordHash);
  console.log('Placement officer account created');
};

seedPlacementOfficer()
  .catch((error) => {
    console.error(`Placement officer seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(closeDatabase);

// seedPlacementOfficer: filter finds missing keys -> await initializeDatabase() -> prepare().get() checks role -> bcrypt.hash(..., 12) -> prepare().run() inserts -> .finally(closeDatabase) cleans up.
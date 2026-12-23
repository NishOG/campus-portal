//authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const createToken = (user) =>
  jwt.sign(
    { sub: String(user.id) },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );

exports.registerStudent = asyncHandler(async (req, res) => {
  const db = getDatabase();
  const email = req.body.email.trim().toLowerCase();
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, 'student')`
    )
    .run(req.body.name.trim(), email, passwordHash);
  const user = db
    .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
    .get(Number(result.lastInsertRowid));
  return res.status(201).json({
    success: true,
    message: 'Student account created; create a profile to apply to drives',
    data: { user },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const user = getDatabase()
    .prepare(
      `SELECT id, name, email, password_hash, role
       FROM users
       WHERE email = ? AND is_active = 1`
    )
    .get(email);

  if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { user: publicUser(user), token: createToken(user) },
  });
});

exports.getCurrentUser = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Authenticated user retrieved',
    data: { user: publicUser(req.user) },
  });
});

exports.createRecruiter = asyncHandler(async (req, res) => {
  const db = getDatabase();
  const email = req.body.email.trim().toLowerCase();
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, 'recruiter')`
    )
    .run(req.body.name.trim(), email, passwordHash);
  const user = db
    .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
    .get(Number(result.lastInsertRowid));

  return res.status(201).json({
    success: true,
    message: 'Recruiter account created',
    data: { user },
  });
});

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/db');

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const createToken = (user) =>
  jwt.sign(
    { sub: String(user.id), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );

const registerUserWithRole = async (req, res, role, successMessage) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const db = getDatabase();
    const cleanEmail = email.trim().toLowerCase();

    const existingUser = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(cleanEmail);
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
      )
      .run(name.trim(), cleanEmail, passwordHash, role);

    const user = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    return res.status(201).json({
      success: true,
      message: successMessage,
      data: { user },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.registerStudent = (req, res) =>
  registerUserWithRole(
    req,
    res,
    'student',
    'Student account created; create a profile to apply to drives'
  );

exports.createRecruiter = (req, res) =>
  registerUserWithRole(req, res, 'recruiter', 'Recruiter account created');

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = getDatabase()
      .prepare(
        `SELECT id, name, email, password_hash, role
         FROM users
         WHERE email = ? AND is_active = 1`
      )
      .get(cleanEmail);

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { user: publicUser(user), token: createToken(user) },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.getCurrentUser = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      message: 'Authenticated user retrieved',
      data: { user: publicUser(req.user) },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/db');

const protect = (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token has expired' });
    }
    return res.status(401).json({ message: 'Invalid authentication token' });
  }

  const userId = Number(decoded.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ message: 'Invalid authentication token' });
  }

  const user = getDatabase()
    .prepare(
      `SELECT id, name, email, role
       FROM users
       WHERE id = ? AND is_active = 1`
    )
    .get(userId);

  if (!user) {
    return res.status(401).json({ message: 'Account is unavailable' });
  }

  req.user = user;
  return next();
};

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      message: 'You do not have permission to access this resource',
    });
  }

  return next();
};

module.exports = { protect, authorize };
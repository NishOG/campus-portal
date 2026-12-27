const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/db');
const ApiError = require('../utils/ApiError');

// header-extraction and Reading the token
const protect = (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'Authentication required'));
  }

  // cryptographic verification
  // structure,signature,expiry

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return next(new ApiError(401, 'Token has expired'));
    }
    return next(new ApiError(401, 'Invalid authentication token'));
  }

  // turn the verified JWT payload into an actual, active SQLite user record

  const userId = Number(decoded.sub);
  if (!Number.isSafeInteger(userId)) {
    return next(new ApiError(401, 'Invalid authentication token'));
  }

  const user = getDatabase()
    .prepare(
      `SELECT id, name, email, role
       FROM users
       WHERE id = ? AND is_active = 1`
    )
    .get(userId);

  if (!user) {
    return next(new ApiError(401, 'Account is unavailable'));
  }

  req.user = user;
  return next();
};

const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to access this resource'));
    }
    return next();
  };

module.exports = { authorize, protect };
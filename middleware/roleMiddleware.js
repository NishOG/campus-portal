const ApiError = require('../utils/ApiError');

// Restrict a route to one or more roles.
// Assumes `protect` ran first — req.user must be set. If `protect` is missing
// from a route, this middleware fails closed with 403 rather than crashing.
exports.authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    throw new ApiError(403, 'Forbidden');
  }
  return next();
};
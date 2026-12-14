const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Authenticate bearer tokens and attach the user.
// req.user is loaded from MongoDB on every request — the token payload is
// only used to identify the user id. Role, name, phone, and any other
// attribute always come from the current DB state, so a role change takes
// effect immediately and a deleted user's tokens stop working on next use.
exports.protect = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;
  // Scheme name is case-insensitive per RFC 7235 — accept Bearer, bearer, BEARER.
  if (!authorization || !/^Bearer\s+/i.test(authorization)) {
    throw new ApiError(401, 'Not authorized');
  }

  const token = authorization.split(' ')[1];
  let decoded;
  // jwt.verify throws synchronously for invalid/expired tokens — this is the
  // only legitimate try/catch in the project, because asyncHandler catches
  // promise rejections, not sync throws.
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new ApiError(401, 'Not authorized');
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new ApiError(401, 'Not authorized');
  }

  req.user = user;
  return next();
});
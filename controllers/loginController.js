const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');

// Return only the fields a client is allowed to see.
// This is a whitelist: even if User.toJSON is removed, the password
// will never appear in a login or me response.
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
});

// Authenticate a user and issue a JWT.
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({
    email: String(email).toLowerCase(),
  }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: sanitizeUser(user),
      token: generateToken(user._id),   // pass id, not the whole document
    },
  });
});

// Return the currently authenticated user.
exports.me = asyncHandler(async (req, res) =>
  res.status(200).json({
    success: true,
    message: 'Authenticated user',
    data: sanitizeUser(req.user),
  })
);
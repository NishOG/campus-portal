const User = require('../models/User');
const Tenant = require('../models/Tenant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');

// Whitelist of fields a client is allowed to see.
// Even if User.toJSON is removed, the password never appears in this response.
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
});

// Register a public tenant account.
// The role is forced to 'tenant' — a client-supplied role is ignored.
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'name, email, and password are required');
  }

  const existingUser = await User.findOne({
    email: String(email).toLowerCase(),
  });
  if (existingUser) {
    throw new ApiError(400, 'Email already registered');
  }

  // User.create triggers the pre('save') hook in User.js, which hashes the password.
  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: 'tenant', // forced — never trusted from req.body
  });

  // Reverse link: if a Tenant record already exists with this email and no
  // user yet, attach the new User to it. Combined with tenantController's
  // forward link, the link forms regardless of which side is created first.
  const existingTenant = await Tenant.findOne({
    email: String(email).toLowerCase(),
    user: { $exists: false },
    isDeleted: false,
  });
  if (existingTenant) {
    existingTenant.user = user._id;
    await existingTenant.save();
  }

  return res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      user: sanitizeUser(user),
      token: generateToken(user),
    },
  });
});
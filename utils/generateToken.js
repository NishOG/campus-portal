const jwt = require('jsonwebtoken');

// Sign a JWT containing only the user's id.
// The role is intentionally NOT in the payload: `protect` re-reads the
// user from MongoDB on every request, so authority is always current.
// If you later add an informational claim (e.g. role for UI hints),
// document it here as "never trusted server-side".
const generateToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

module.exports = generateToken;
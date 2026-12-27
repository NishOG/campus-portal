const ApiError = require('../utils/ApiError');

// Ensures value is a non-empty trimmed string. cannot be empty
const requireText = (value, field) => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ApiError(400, `${field} is required`);
  }
};

// Helper Function Instead of taking (req, res, next), it takes body (the parsed JSON object req.body) so both registration and login can reuse the same email/password checks : Checks email and password are non-empty strings, then runs a basic format regex on body.email.trim().

const validateCredentials = (body) => {
  requireText(body.email, 'email');
  requireText(body.password, 'password');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
    throw new ApiError(400, 'email must be valid');
  }
};

// Guard the body Where we enforce Requiring name and valid credentials In the password length to be greater than or equal to 8
const validateStudentRegistration = (req, res, next) => {
  try {
    const body = req.body || {};
    requireText(body.name, 'name');
    validateCredentials(body);
    if (body.password.length < 8) {
      throw new ApiError(400, 'password must contain at least 8 characters');
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

// Running exact same check as student registration 
const validateRecruiter = (req, res, next) => {
  try {
    const body = req.body || {};
    requireText(body.name, 'name');
    validateCredentials(body);
    if (body.password.length < 8) {
      throw new ApiError(400, 'password must contain at least 8 characters');
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

// Running only validate credentials
const validateLogin = (req, res, next) => {
  try {
    validateCredentials(req.body || {});
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  validateLogin,
  validateRecruiter,
  validateStudentRegistration,
};

// authValidation.js: body helper checks text + regex (.test() -> bool); return next() passes, catch sends ApiError(400) to errorHandler.
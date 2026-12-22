const ApiError = require('../utils/ApiError');

const requireText = (value, field) => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ApiError(400, `${field} is required`);
  }
};

const validateCredentials = (body) => {
  requireText(body.email, 'email');
  requireText(body.password, 'password');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
    throw new ApiError(400, 'email must be valid');
  }
};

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

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const isValidEmail = (email) =>
  typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const validateRegistration = (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (!isNonEmptyString(name)) {
    return res.status(400).json({ message: 'name is required' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'email must be valid' });
  }
  if (!isNonEmptyString(password)) {
    return res.status(400).json({ message: 'password is required' });
  }
  if (password.length < 8) {
    return res.status(400).json({
      message: 'password must contain at least 8 characters',
    });
  }

  return next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};

  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'email must be valid' });
  }
  if (!isNonEmptyString(password)) {
    return res.status(400).json({ message: 'password is required' });
  }

  return next();
};

module.exports = {
  validateLogin,
  validateRecruiter: validateRegistration,
  validateStudentRegistration: validateRegistration,
};
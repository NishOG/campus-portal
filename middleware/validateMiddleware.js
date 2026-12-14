const validCategories = ['plumbing', 'electrical', 'wifi', 'cleaning', 'other'];
const validPriorities = ['low', 'medium', 'high'];
const validStatuses = ['open', 'in-progress', 'resolved'];
const validTenantStatuses = ['active', 'notice', 'vacated'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sendErrors = (res, errors) =>
  res.status(400).json({
    success: false,
    message: 'Validation failed',
    data: {},
    errors,
  });

exports.validateRegister = (req, res, next) => {
  const errors = [];
  if (!req.body.name || !String(req.body.name).trim()) errors.push('name is required');
  if (!EMAIL_RE.test(req.body.email || '')) errors.push('valid email is required');
  if (!req.body.password || String(req.body.password).length < 6) {
    errors.push('password must be at least 6 characters');
  }
  return errors.length ? sendErrors(res, errors) : next();
};

exports.validateLogin = (req, res, next) => {
  const errors = [];
  if (!req.body.email) errors.push('email is required');
  if (!req.body.password) errors.push('password is required');
  return errors.length ? sendErrors(res, errors) : next();
};

exports.validateTenant = (req, res, next) => {
  const errors = [];
  if (!req.body.name || !String(req.body.name).trim()) errors.push('name is required');
  if (!req.body.email) {
    errors.push('email is required');
  } else if (!EMAIL_RE.test(req.body.email)) {
    errors.push('valid email is required');
  }
  if (!req.body.phone || !String(req.body.phone).trim()) errors.push('phone is required');
  if (req.body.rentAmount === undefined || req.body.rentAmount === null) {
    errors.push('rentAmount is required');
  } else if (Number(req.body.rentAmount) < 0) {
    errors.push('rentAmount must be 0 or greater');
  }
  if (req.body.status && !validTenantStatuses.includes(req.body.status)) {
    errors.push('status is invalid');
  }
  return errors.length ? sendErrors(res, errors) : next();
};

exports.validateTenantUpdate = (req, res, next) => {
  const errors = [];
  if (req.body.name !== undefined && !String(req.body.name).trim()) {
    errors.push('name cannot be empty');
  }
  if (req.body.email !== undefined && !EMAIL_RE.test(req.body.email || '')) {
    errors.push('valid email is required');
  }
  if (req.body.phone !== undefined && !String(req.body.phone).trim()) {
    errors.push('phone cannot be empty');
  }
  if (
    req.body.rentAmount !== undefined &&
    (Number.isNaN(Number(req.body.rentAmount)) || Number(req.body.rentAmount) < 0)
  ) {
    errors.push('rentAmount must be 0 or greater');
  }
  if (req.body.status !== undefined && !validTenantStatuses.includes(req.body.status)) {
    errors.push('status is invalid');
  }
  return errors.length ? sendErrors(res, errors) : next();
};

exports.validateRent = (req, res, next) => {
  const errors = [];
  if (!req.body.tenant) errors.push('tenant is required');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(req.body.month || '')) {
    errors.push('month must use YYYY-MM format');
  }
  if (!(Number(req.body.amount) > 0)) errors.push('amount must be greater than 0');
  if (!req.body.dueDate || Number.isNaN(new Date(req.body.dueDate).getTime())) {
    errors.push('dueDate must be a valid date');
  }
  return errors.length ? sendErrors(res, errors) : next();
};

exports.validateComplaint = (req, res, next) => {
  const errors = [];
  if (!req.body.title || !String(req.body.title).trim()) errors.push('title is required');
  if (!req.body.description || !String(req.body.description).trim()) {
    errors.push('description is required');
  }
  if (req.body.category && !validCategories.includes(req.body.category)) {
    errors.push('category is invalid');
  }
  if (req.body.priority && !validPriorities.includes(req.body.priority)) {
    errors.push('priority is invalid');
  }
  return errors.length ? sendErrors(res, errors) : next();
};

exports.validateComplaintStatus = (req, res, next) => {
  const errors = [];
  if (!req.body.status) {
    errors.push('status is required');
  } else if (!validStatuses.includes(req.body.status)) {
    errors.push('status is invalid');
  }
  if (
    req.body.status === 'resolved' &&
    (!req.body.resolutionNote || !String(req.body.resolutionNote).trim())
  ) {
    errors.push('resolutionNote is required when resolved');
  }
  return errors.length ? sendErrors(res, errors) : next();
};

exports.validateIdProof = (req, res, next) => {
  const errors = [];
  if (!req.body.fileName) errors.push('fileName is required');
  if (!req.body.base64Data) errors.push('base64Data is required');
  return errors.length ? sendErrors(res, errors) : next();
};
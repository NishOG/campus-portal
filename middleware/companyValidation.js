const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateCompanyId = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return next(new ApiError(400, 'Invalid company ID'));
  }
  return next();
};

const validateCreateCompany = (req, res, next) => {
  const { name, industry, website, recruiter } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    return next(new ApiError(400, 'Company name is required'));
  }
  if (!industry || typeof industry !== 'string' || !industry.trim()) {
    return next(new ApiError(400, 'Industry is required'));
  }
  if (website !== undefined && website !== null && typeof website !== 'string') {
    return next(new ApiError(400, 'Website must be a string'));
  }
  if (recruiter !== undefined && !isValidObjectId(recruiter)) {
    return next(new ApiError(400, 'Invalid recruiter ID'));
  }

  return next();
};

const validateUpdateCompany = (req, res, next) => {
  const allowedFields = ['name', 'industry', 'website', 'recruiter'];
  const keys = Object.keys(req.body || {});

  if (keys.length === 0) {
    return next(new ApiError(400, 'At least one field is required for update'));
  }
  if (keys.some((key) => !allowedFields.includes(key))) {
    return next(new ApiError(400, 'Update contains unsupported fields'));
  }
  if (req.body.name !== undefined && (typeof req.body.name !== 'string' || !req.body.name.trim())) {
    return next(new ApiError(400, 'Company name must be a non-empty string'));
  }
  if (req.body.industry !== undefined && (typeof req.body.industry !== 'string' || !req.body.industry.trim())) {
    return next(new ApiError(400, 'Industry must be a non-empty string'));
  }
  if (req.body.website !== undefined && req.body.website !== null && typeof req.body.website !== 'string') {
    return next(new ApiError(400, 'Website must be a string'));
  }
  if (req.body.recruiter !== undefined && !isValidObjectId(req.body.recruiter)) {
    return next(new ApiError(400, 'Invalid recruiter ID'));
  }

  return next();
};

module.exports = {
  validateCompanyId,
  validateCreateCompany,
  validateUpdateCompany,
};

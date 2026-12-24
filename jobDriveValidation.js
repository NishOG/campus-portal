const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const VALID_STATUSES = ['draft', 'open', 'closed'];
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateDriveId = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return next(new ApiError(400, 'Invalid job drive ID'));
  }
  return next();
};

const validateCreateDrive = (req, res, next) => {
  const { company, title, roleTitle, description, packageLpa, deadline, status } = req.body || {};

  if (!company || !isValidObjectId(company)) {
    return next(new ApiError(400, 'Valid company ID is required'));
  }
  if (!title || typeof title !== 'string' || !title.trim()) {
    return next(new ApiError(400, 'Drive title is required'));
  }
  if (!roleTitle || typeof roleTitle !== 'string' || !roleTitle.trim()) {
    return next(new ApiError(400, 'Role title is required'));
  }
  if (!description || typeof description !== 'string' || !description.trim()) {
    return next(new ApiError(400, 'Description is required'));
  }
  if (typeof packageLpa !== 'number' || Number.isNaN(packageLpa) || packageLpa < 0) {
    return next(new ApiError(400, 'packageLpa must be a non-negative number'));
  }
  if (!deadline || Number.isNaN(Date.parse(deadline))) {
    return next(new ApiError(400, 'A valid deadline date is required'));
  }
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    return next(new ApiError(400, 'Status must be one of draft, open, closed'));
  }

  return next();
};

const validateUpdateDrive = (req, res, next) => {
  const allowedFields = ['company', 'title', 'roleTitle', 'description', 'packageLpa', 'deadline', 'status'];
  const keys = Object.keys(req.body || {});

  if (keys.length === 0) {
    return next(new ApiError(400, 'At least one field is required for update'));
  }
  if (keys.some((key) => !allowedFields.includes(key))) {
    return next(new ApiError(400, 'Update contains unsupported fields'));
  }
  if (req.body.company !== undefined && !isValidObjectId(req.body.company)) {
    return next(new ApiError(400, 'Invalid company ID'));
  }
  if (req.body.packageLpa !== undefined && (typeof req.body.packageLpa !== 'number' || req.body.packageLpa < 0)) {
    return next(new ApiError(400, 'packageLpa must be a non-negative number'));
  }
  if (req.body.deadline !== undefined && Number.isNaN(Date.parse(req.body.deadline))) {
    return next(new ApiError(400, 'Invalid deadline date'));
  }
  if (req.body.status !== undefined && !VALID_STATUSES.includes(req.body.status)) {
    return next(new ApiError(400, 'Status must be one of draft, open, closed'));
  }

  return next();
};

module.exports = {
  validateDriveId,
  validateCreateDrive,
  validateUpdateDrive,
};

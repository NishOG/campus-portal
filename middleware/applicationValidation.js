const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const VALID_STATUSES = ['applied', 'shortlisted', 'rejected', 'withdrawn'];
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateApplicationId = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return next(new ApiError(400, 'Invalid application ID'));
  }
  return next();
};
// Middleware: checks that a valid drive ID and student ID are sent when applying.
const validateApplicationCreate = (req, res, next) => {
  const { drive, student } = req.body || {};

  if (!drive || !isValidObjectId(drive)) {
    return next(new ApiError(400, 'Valid drive ID is required'));
  }
  if (!student || !isValidObjectId(student)) {
    return next(new ApiError(400, 'Valid student profile ID is required'));
  }

  return next();
};

const validateApplicationStatus = (req, res, next) => {
  const { status } = req.body || {};
  if (!status || !VALID_STATUSES.includes(status)) {
    return next(new ApiError(400, 'Status must be one of applied, shortlisted, rejected, withdrawn'));
  }
  return next();
};

module.exports = {
  validateApplicationId,
  validateApplicationCreate,
  validateApplicationStatus,
};

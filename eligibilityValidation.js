const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateDriveIdParam = (req, res, next) => {
  if (!isValidObjectId(req.params.driveId)) {
    return next(new ApiError(400, 'Invalid drive ID'));
  }
  return next();
};

const validateEligibilityRule = (req, res, next) => {
  const { drive, minCgpa, maxBacklogs, allowedBranches } = req.body || {};

  if (!drive || !isValidObjectId(drive)) {
    return next(new ApiError(400, 'Valid drive ID is required'));
  }
  if (typeof minCgpa !== 'number' || Number.isNaN(minCgpa) || minCgpa < 0 || minCgpa > 10) {
    return next(new ApiError(400, 'minCgpa must be a number between 0 and 10'));
  }
  if (maxBacklogs !== undefined && (!Number.isInteger(maxBacklogs) || maxBacklogs < 0)) {
    return next(new ApiError(400, 'maxBacklogs must be a non-negative integer'));
  }
  if (allowedBranches !== undefined && !Array.isArray(allowedBranches)) {
    return next(new ApiError(400, 'allowedBranches must be an array of strings'));
  }

  return next();
};

module.exports = {
  validateDriveIdParam,
  validateEligibilityRule,
};

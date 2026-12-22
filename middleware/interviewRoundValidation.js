const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const VALID_STATUSES = ['scheduled', 'passed', 'failed', 'cancelled'];
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateRoundId = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return next(new ApiError(400, 'Invalid interview round ID'));
  }
  return next();
};

const validateRoundCreate = (req, res, next) => {
  const { application, roundNumber, roundName, scheduledAt, status } = req.body || {};

  if (!application || !isValidObjectId(application)) {
    return next(new ApiError(400, 'Valid application ID is required'));
  }
  if (!Number.isInteger(roundNumber) || roundNumber < 1) {
    return next(new ApiError(400, 'roundNumber must be a positive integer'));
  }
  if (!roundName || typeof roundName !== 'string' || !roundName.trim()) {
    return next(new ApiError(400, 'roundName is required'));
  }
  if (scheduledAt !== undefined && scheduledAt !== null && Number.isNaN(Date.parse(scheduledAt))) {
    return next(new ApiError(400, 'scheduledAt must be a valid date'));
  }
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    return next(new ApiError(400, 'Status must be one of scheduled, passed, failed, cancelled'));
  }

  return next();
};

const validateRoundStatus = (req, res, next) => {
  const { status, feedback } = req.body || {};
  if (!status || !VALID_STATUSES.includes(status)) {
    return next(new ApiError(400, 'Status must be one of scheduled, passed, failed, cancelled'));
  }
  if (feedback !== undefined && typeof feedback !== 'string') {
    return next(new ApiError(400, 'feedback must be a string'));
  }
  return next();
};

module.exports = {
  validateRoundId,
  validateRoundCreate,
  validateRoundStatus,
};

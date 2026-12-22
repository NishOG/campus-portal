const ApiError = require('../utils/ApiError');

const validatePdfContentType = (req, res, next) => {
  if (!req.is('application/pdf')) {
    return next(new ApiError(415, 'Content-Type must be application/pdf'));
  }
  return next();
};

const isNumericInput = (value) =>
  (typeof value === 'number' ||
    (typeof value === 'string' && value.trim().length > 0)) &&
  Number.isFinite(Number(value));

const validateProfileBody = (req, res, next) => {
  const body = req.body || {};
  const allowedFields = ['branch', 'cgpa', 'graduationYear', 'backlogs'];
  const unknownFields = Object.keys(body).filter((field) => !allowedFields.includes(field));
  if (unknownFields.length > 0) {
    return next(new ApiError(400, `Unsupported field: ${unknownFields[0]}`));
  }
  if (typeof body.branch !== 'string' || body.branch.trim().length === 0) {
    return next(new ApiError(400, 'branch is required'));
  }
  if (
    !isNumericInput(body.cgpa) ||
    Number(body.cgpa) < 0 ||
    Number(body.cgpa) > 10
  ) {
    return next(new ApiError(400, 'cgpa must be between 0 and 10'));
  }
  if (
    !isNumericInput(body.graduationYear) ||
    !Number.isInteger(Number(body.graduationYear)) ||
    Number(body.graduationYear) < 2000 ||
    Number(body.graduationYear) > 2200
  ) {
    return next(new ApiError(400, 'graduationYear must be a valid year'));
  }
  if (
    body.backlogs !== undefined &&
    (!isNumericInput(body.backlogs) ||
      !Number.isInteger(Number(body.backlogs)) ||
      Number(body.backlogs) < 0)
  ) {
    return next(new ApiError(400, 'backlogs must be a non-negative integer'));
  }
  return next();
};

const validateStudentProfileQuery = (req, res, next) => {
  const { minCgpa, maxCgpa, graduationYear, page, limit, sort, order } = req.query;
  const isCgpa = (value) =>
    value !== '' &&
    typeof value === 'string' &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0 &&
    Number(value) <= 10;

  if (
    req.query.branch !== undefined &&
    (typeof req.query.branch !== 'string' ||
      req.query.branch.trim().length === 0 ||
      req.query.branch.length > 100)
  ) {
    return next(new ApiError(400, 'branch must be a non-empty string'));
  }

  if (minCgpa !== undefined && !isCgpa(minCgpa)) {
    return next(new ApiError(400, 'minCgpa must be between 0 and 10'));
  }
  if (maxCgpa !== undefined && !isCgpa(maxCgpa)) {
    return next(new ApiError(400, 'maxCgpa must be between 0 and 10'));
  }
  if (
    minCgpa !== undefined &&
    maxCgpa !== undefined &&
    Number(minCgpa) > Number(maxCgpa)
  ) {
    return next(new ApiError(400, 'minCgpa cannot exceed maxCgpa'));
  }
  if (
    graduationYear !== undefined &&
    (!Number.isInteger(Number(graduationYear)) ||
      Number(graduationYear) < 2000 ||
      Number(graduationYear) > 2200)
  ) {
    return next(new ApiError(400, 'graduationYear must be a valid year'));
  }
  if (page !== undefined && (!/^\d+$/.test(page) || Number(page) < 1)) {
    return next(new ApiError(400, 'page must be a positive integer'));
  }
  if (
    limit !== undefined &&
    (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100)
  ) {
    return next(new ApiError(400, 'limit must be an integer between 1 and 100'));
  }
  if (sort !== undefined && !['cgpa', 'graduationYear', 'createdAt'].includes(sort)) {
    return next(new ApiError(400, 'sort must be cgpa, graduationYear, or createdAt'));
  }
  if (order !== undefined && !['asc', 'desc'].includes(order)) {
    return next(new ApiError(400, 'order must be asc or desc'));
  }
  return next();
};

module.exports = {
  validatePdfContentType,
  validateProfileBody,
  validateStudentProfileQuery,
};

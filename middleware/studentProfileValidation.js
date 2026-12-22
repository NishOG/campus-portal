const isNumericInput = (value) =>
  (typeof value === 'number' ||
    (typeof value === 'string' && value.trim().length > 0)) &&
  Number.isFinite(Number(value));

const isCgpaValue = (value) =>
  value !== '' &&
  typeof value === 'string' &&
  Number.isFinite(Number(value)) &&
  Number(value) >= 0 &&
  Number(value) <= 10;

const validatePdfContentType = (req, res, next) => {
  if (!req.is('application/pdf')) {
    return res.status(415).json({ message: 'Content-Type must be application/pdf' });
  }
  return next();
};

const validateProfileBody = (req, res, next) => {
  const body = req.body || {};
  const allowedFields = ['branch', 'cgpa', 'graduationYear', 'backlogs'];

  const unknownField = Object.keys(body).find((field) => !allowedFields.includes(field));
  if (unknownField) {
    return res.status(400).json({ message: `Unsupported field: ${unknownField}` });
  }

  if (typeof body.branch !== 'string' || body.branch.trim().length === 0) {
    return res.status(400).json({ message: 'branch is required' });
  }

  const cgpa = Number(body.cgpa);
  if (!isNumericInput(body.cgpa) || cgpa < 0 || cgpa > 10) {
    return res.status(400).json({ message: 'cgpa must be between 0 and 10' });
  }

  const graduationYear = Number(body.graduationYear);
  if (
    !isNumericInput(body.graduationYear) ||
    !Number.isInteger(graduationYear) ||
    graduationYear < 2000 ||
    graduationYear > 2200
  ) {
    return res.status(400).json({ message: 'graduationYear must be a valid year' });
  }

  if (body.backlogs !== undefined) {
    const backlogs = Number(body.backlogs);
    if (!isNumericInput(body.backlogs) || !Number.isInteger(backlogs) || backlogs < 0) {
      return res.status(400).json({ message: 'backlogs must be a non-negative integer' });
    }
  }

  return next();
};

const validateStudentProfileQuery = (req, res, next) => {
  const { branch, minCgpa, maxCgpa, graduationYear, page, limit, sort, order } = req.query;

  if (
    branch !== undefined &&
    (typeof branch !== 'string' || branch.trim().length === 0 || branch.length > 100)
  ) {
    return res.status(400).json({ message: 'branch must be a non-empty string' });
  }

  if (minCgpa !== undefined && !isCgpaValue(minCgpa)) {
    return res.status(400).json({ message: 'minCgpa must be between 0 and 10' });
  }

  if (maxCgpa !== undefined && !isCgpaValue(maxCgpa)) {
    return res.status(400).json({ message: 'maxCgpa must be between 0 and 10' });
  }

  if (minCgpa !== undefined && maxCgpa !== undefined && Number(minCgpa) > Number(maxCgpa)) {
    return res.status(400).json({ message: 'minCgpa cannot exceed maxCgpa' });
  }

  if (graduationYear !== undefined) {
    const year = Number(graduationYear);
    if (!Number.isInteger(year) || year < 2000 || year > 2200) {
      return res.status(400).json({ message: 'graduationYear must be a valid year' });
    }
  }

  if (page !== undefined && (!/^\d+$/.test(page) || Number(page) < 1)) {
    return res.status(400).json({ message: 'page must be a positive integer' });
  }

  if (limit !== undefined && (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100)) {
    return res.status(400).json({ message: 'limit must be an integer between 1 and 100' });
  }

  if (sort !== undefined && !['cgpa', 'graduationYear', 'createdAt'].includes(sort)) {
    return res.status(400).json({ message: 'sort must be cgpa, graduationYear, or createdAt' });
  }

  if (order !== undefined && !['asc', 'desc'].includes(order)) {
    return res.status(400).json({ message: 'order must be asc or desc' });
  }

  return next();
};

module.exports = {
  validatePdfContentType,
  validateProfileBody,
  validateStudentProfileQuery,
};
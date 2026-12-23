// applicationController.js
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createShortlistCsvStream } = require('../utils/shortlistCsvStream');

const listApplications = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.drive) filter.drive = String(req.query.drive).trim();
  if (req.query.student) filter.student = String(req.query.student).trim();
  if (req.query.status) filter.status = String(req.query.status).trim();

  const applications = await Application.find(filter)
    .populate('drive', 'title roleTitle status')
    .populate('student', 'fullName branch cgpa')
    .sort({ appliedAt: -1 });

  return res.status(200).json({
    success: true,
    message: 'Applications fetched',
    data: applications,
  });
});

const applyToDrive = asyncHandler(async (req, res) => {
  const { drive, student } = req.body;

  const existing = await Application.findOne({ drive, student });
  if (existing) {
    throw new ApiError(409, 'Already applied to this drive');
  }

  try {
    const application = await Application.create({
      drive,
      student,
      status: 'applied',
    });

    return res.status(201).json({
      success: true,
      message: 'Application submitted',
      data: application,
    });
  } catch (error) {
    if (error && error.code === 11000) {
      throw new ApiError(409, 'Duplicate application');
    }
    throw error;
  }
});

const updateApplicationStatus = asyncHandler(async (req, res) => {
  const application = await Application.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true, runValidators: true }
  );

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Application status updated',
    data: application,
  });
});

const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await Application.findByIdAndUpdate(
    req.params.id,
    { status: 'withdrawn' },
    { new: true }
  );

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Application withdrawn',
    data: application,
  });
});

const exportShortlistCsv = asyncHandler(async (req, res, next) => {
  const filter = { status: 'shortlisted' };
  if (req.query.driveId) filter.drive = String(req.query.driveId).trim();

  const rows = await Application.find(filter).lean();

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="shortlist.csv"');

  const stream = createShortlistCsvStream(rows);
  stream.on('error', (error) => next(error));
  stream.pipe(res);
});

module.exports = {
  listApplications,
  applyToDrive,
  updateApplicationStatus,
  withdrawApplication,
  exportShortlistCsv,
};

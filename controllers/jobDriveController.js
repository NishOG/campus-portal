//jobDriveController.js
const JobDrive = require('../models/JobDrive');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listDrives = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.q) {
    const query = String(req.query.q).trim();
    filter.$or = [
      { title: { $regex: query, $options: 'i' } },
      { roleTitle: { $regex: query, $options: 'i' } },
    ];
  }
  if (req.query.status) {
    filter.status = String(req.query.status).trim();
  }
  if (req.query.company) {
    filter.company = String(req.query.company).trim();
  }

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const [items, total] = await Promise.all([
    JobDrive.find(filter)
      .populate('company', 'name industry website')
      .sort({ deadline: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    JobDrive.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Job drives fetched',
    data: { items, total, page, limit },
  });
});

const getDriveById = asyncHandler(async (req, res) => {
  const drive = await JobDrive.findById(req.params.id).populate(
    'company',
    'name industry website'
  );

  if (!drive) {
    throw new ApiError(404, 'Job drive not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Job drive fetched',
    data: drive,
  });
});

const createDrive = asyncHandler(async (req, res) => {
  const userId = req.user ? req.user._id || req.user.id : undefined;

  const drive = await JobDrive.create({
    company: req.body.company,
    title: req.body.title.trim(),
    roleTitle: req.body.roleTitle.trim(),
    description: req.body.description.trim(),
    packageLpa: req.body.packageLpa,
    deadline: new Date(req.body.deadline),
    status: req.body.status || 'open',
    createdBy: userId,
  });

  return res.status(201).json({
    success: true,
    message: 'Job drive created',
    data: drive,
  });
});

const updateDrive = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (typeof updates.title === 'string') updates.title = updates.title.trim();
  if (typeof updates.roleTitle === 'string') updates.roleTitle = updates.roleTitle.trim();
  if (typeof updates.description === 'string') updates.description = updates.description.trim();
  if (updates.deadline !== undefined) updates.deadline = new Date(updates.deadline);

  const drive = await JobDrive.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!drive) {
    throw new ApiError(404, 'Job drive not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Job drive updated',
    data: drive,
  });
});

module.exports = {
  listDrives,
  getDriveById,
  createDrive,
  updateDrive,
};

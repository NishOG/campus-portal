const Complaint = require('../models/Complaint');
const Tenant = require('../models/Tenant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Escape regex special characters so user input is treated as literal text,
// not as a regular expression pattern.
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Create a complaint for the authenticated tenant.
// Limit rule: a tenant may have at most 3 open complaints.
exports.createComplaint = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findOne({ user: req.user._id, isDeleted: false });
  if (!tenant) throw new ApiError(404, 'Tenant record not found');

  const openCount = await Complaint.countDocuments({
    tenant: tenant._id,
    status: 'open',
  });
  if (openCount >= 3) {
    throw new ApiError(400, 'Open complaint limit reached');
  }

  const complaint = await Complaint.create({
    tenant: tenant._id,
    title: req.body.title,
    description: req.body.description,
    category: req.body.category,
    priority: req.body.priority,
  });

  return res.status(201).json({
    success: true,
    message: 'Complaint created',
    data: complaint,
  });
});

// List complaints.
// Owner sees all; a tenant sees only their own.
// Supports filtering (status, priority), case-insensitive search, sorting, pagination.
exports.getComplaints = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
  const filter = {};

  // Access rule for listing: tenants are scoped to their own records.
  if (req.user.role === 'tenant') {
    const tenant = await Tenant.findOne({
      user: req.user._id,
      isDeleted: false,
    });
    if (!tenant) throw new ApiError(404, 'Tenant record not found');
    filter.tenant = tenant._id;
  }

  // Owners may optionally filter by a specific tenant.
  if (req.query.tenant && req.user.role === 'owner') {
    filter.tenant = req.query.tenant;
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;

  if (req.query.search) {
    const term = escapeRegex(req.query.search);
    filter.$or = [
      { title: { $regex: term, $options: 'i' } },
      { description: { $regex: term, $options: 'i' } },
    ];
  }

  // Sort allow-list prevents injection through the sort query parameter.
  const allowedSort = ['title', 'priority', 'status', 'createdAt'];
  const sortKey = allowedSort.includes(req.query.sort)
    ? req.query.sort
    : 'createdAt';
  const sort = { [sortKey]: -1 };

  const total = await Complaint.countDocuments(filter);
  const complaints = await Complaint.find(filter)
    .populate('tenant', 'name email')
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Complaints retrieved',
    data: complaints,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

// Retrieve one complaint.
// Access rule is enforced at the route level by requireComplaintSelfOrOwner
// before this handler runs. The controller assumes the caller is authorised.
exports.getComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id)
    .populate('tenant', 'name email')
    .lean();
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  return res.status(200).json({
    success: true,
    message: 'Complaint retrieved',
    data: complaint,
  });
});

// Update complaint status and resolution details.
// Data rule (validateComplaintStatus) must be attached to this route and
// enforces that a 'resolved' status includes a resolutionNote.
exports.updateComplaintStatus = asyncHandler(async (req, res) => {
  const update = { status: req.body.status };
  if (req.body.resolutionNote !== undefined) {
    update.resolutionNote = req.body.resolutionNote;
  }
  if (req.body.status === 'resolved') {
    update.resolvedAt = new Date();
  }

  const complaint = await Complaint.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  });
  if (!complaint) throw new ApiError(404, 'Complaint not found');

  return res.status(200).json({
    success: true,
    message: 'Complaint status updated',
    data: complaint,
  });
});
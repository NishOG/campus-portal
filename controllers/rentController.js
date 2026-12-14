const RentPayment = require('../models/RentPayment');
const Tenant = require('../models/Tenant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Create a monthly rent payment record.
// Data rule (validateRent middleware) enforces month format, amount > 0,
// valid dueDate, and tenant presence on the route. The tenant check here
// is a backstop against a missing/misrouted validateRent.
exports.createRent = asyncHandler(async (req, res) => {
  if (!req.body.tenant) {
    throw new ApiError(400, 'tenant is required');
  }

  const tenant = await Tenant.findOne({
    _id: req.body.tenant,
    isDeleted: false,
  });
  if (!tenant) throw new ApiError(404, 'Tenant not found');

  const rent = await RentPayment.create({
    tenant: req.body.tenant,
    month: req.body.month,
    amount: req.body.amount,
    dueDate: req.body.dueDate,
  });

  return res.status(201).json({
    success: true,
    message: 'Rent record created',
    data: rent,
  });
});

// List rent records. Owner sees all; tenant sees only their own.
exports.getRent = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
  const filter = {};

  if (req.user.role === 'owner') {
    if (req.query.tenant) filter.tenant = req.query.tenant;
  } else if (req.user.role === 'tenant') {
    const tenant = await Tenant.findOne({
      user: req.user._id,
      isDeleted: false,
    });
    if (!tenant) throw new ApiError(404, 'Tenant record not found');
    filter.tenant = tenant._id;
  } else {
    throw new ApiError(403, 'Invalid role');
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.month) filter.month = req.query.month;

  const allowedSort = ['month', 'amount', 'dueDate', 'paidDate', 'createdAt'];
  const sortKey = allowedSort.includes(req.query.sort)
    ? req.query.sort
    : 'createdAt';
  const sort = { [sortKey]: -1 };

  const total = await RentPayment.countDocuments(filter);
  const records = await RentPayment.find(filter)
    .populate('tenant', 'name email')
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Rent records retrieved',
    data: records,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

// Aggregate rent totals and overdue count.
// totalPending includes both 'pending' and 'overdue' records — any amount
// not yet collected. totalCollected + totalPending = total rent invoiced.
// overdueCount is computed from dueDate so it reflects reality even when
// the stored status has not been updated.
exports.getRentSummary = asyncHandler(async (req, res) => {
  const summary = await RentPayment.aggregate([
    {
      $group: {
        _id: null,
        totalCollected: {
          $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0] },
        },
        totalPending: {
          $sum: { $cond: [{ $ne: ['$status', 'paid'] }, '$amount', 0] },
        },
        overdueCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ['$status', 'paid'] },
                  { $lt: ['$dueDate', new Date()] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const data = summary[0] || {
    totalCollected: 0,
    totalPending: 0,
    overdueCount: 0,
  };
  delete data._id;

  return res.status(200).json({
    success: true,
    message: 'Rent summary retrieved',
    data,
  });
});

// Mark a rent payment as paid.
// Rejects already-paid records so paidDate and markedBy are never overwritten.
exports.payRent = asyncHandler(async (req, res) => {
  const rent = await RentPayment.findById(req.params.id);
  if (!rent) throw new ApiError(404, 'Rent record not found');
  if (rent.status === 'paid') {
    throw new ApiError(400, 'Rent already marked as paid');
  }

  rent.status = 'paid';
  rent.paidDate = new Date();
  rent.markedBy = req.user._id;
  await rent.save();

  return res.status(200).json({
    success: true,
    message: 'Rent payment marked as paid',
    data: rent,
  });
});
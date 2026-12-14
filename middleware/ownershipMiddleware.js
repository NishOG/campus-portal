const Tenant = require('../models/Tenant');
const RentPayment = require('../models/RentPayment');
const Complaint = require('../models/Complaint');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Enforce owner access or ownership of a tenant, rent, or complaint record.
// Dispatch on req.baseUrl:
//   /tenants   → Tenant (ownership via tenant.user)
//   /rent      → RentPayment (ownership via populated tenant.user)
//   /complaints → Complaint (ownership via populated tenant.user)
// If a new resource uses this middleware, add a branch here.
exports.requireSelfOrOwner = asyncHandler(async (req, res, next) => {
  if (req.user.role === 'owner') return next();

  let record;
  let ownerTenant;

  if (req.baseUrl.endsWith('/tenants')) {
    record = await Tenant.findById(req.params.id);
  } else if (req.baseUrl.endsWith('/rent')) {
    record = await RentPayment.findById(req.params.id).populate('tenant', 'user');
  } else if (req.baseUrl.endsWith('/complaints')) {
    record = await Complaint.findById(req.params.id).populate('tenant', 'user');
  }

  if (!record || record.isDeleted) {
    throw new ApiError(404, 'Resource not found');
  }

  if (req.baseUrl.endsWith('/tenants')) {
    ownerTenant = record;
  } else {
    ownerTenant = record.tenant;
  }

  if (
    !ownerTenant ||
    !ownerTenant.user ||
    ownerTenant.user.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'Access denied');
  }

  return next();
});
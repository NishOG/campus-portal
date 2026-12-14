const path = require('path');
const fs = require('fs');
const Tenant = require('../models/Tenant');
const Room = require('../models/Room');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Anchored to this file so uploads work regardless of process.cwd().
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const PROJECT_ROOT = path.join(__dirname, '..');

// Escape regex special characters so user input is treated as literal text.
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Capacity counts only tenants with status 'active'. A tenant on 'notice'
// has given notice but not vacated — the room can be pre-booked for a new
// tenant. Switch to `status: { $in: ['active','notice'] }` if the policy is
// "physically full until vacated".
const getActiveCount = (roomId, excludeTenantId = null) => {
  const query = { room: roomId, status: 'active', isDeleted: false };
  if (excludeTenantId) query._id = { $ne: excludeTenantId };
  return Tenant.countDocuments(query);
};

// Recompute and persist room.isOccupied after any tenant change that may
// affect the room's occupant count.
const syncRoomOccupancy = async (roomId) => {
  if (!roomId) return;
  const activeCount = await getActiveCount(roomId);
  await Room.findByIdAndUpdate(roomId, { isOccupied: activeCount > 0 });
};

// Create a tenant and optionally assign an available room.
exports.createTenant = asyncHandler(async (req, res) => {
  const {
    room,
    name,
    email,
    phone,
    rentAmount,
    securityDeposit,
    emergencyContact,
    status,
  } = req.body;

  if (room) {
    const roomRecord = await Room.findById(room);
    if (!roomRecord) throw new ApiError(404, 'Room not found');
    const activeCount = await getActiveCount(room);
    if (activeCount >= roomRecord.capacity) {
      throw new ApiError(400, 'Room capacity exceeded');
    }
  }

  // Link to an existing tenant-role user account if one exists.
  // The reverse link (register after tenant exists) is handled in
  // registerController — together they make the link bidirectional.
  const linkedUser = email
    ? await User.findOne({ email: String(email).toLowerCase(), role: 'tenant' })
    : null;

  const tenant = await Tenant.create({
    name,
    email,
    phone,
    room,
    rentAmount,
    securityDeposit,
    emergencyContact,
    status,
    user: linkedUser ? linkedUser._id : undefined,
  });

  if (room) await syncRoomOccupancy(room);

  return res.status(201).json({
    success: true,
    message: 'Tenant created',
    data: await Tenant.findById(tenant._id)
      .select('-idProof')
      .populate('room', 'roomNumber floor'),
  });
});

// List tenants with search, filters, sorting, and pagination.
exports.getTenants = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
  const filter = { isDeleted: false };

  if (req.query.search) {
    const term = escapeRegex(req.query.search);
    filter.$or = [
      { name: { $regex: term, $options: 'i' } },
      { email: { $regex: term, $options: 'i' } },
      { phone: { $regex: term, $options: 'i' } },
    ];
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.room) filter.room = req.query.room;

  const allowedSort = ['name', 'email', 'rentAmount', 'joinDate', 'createdAt'];
  const sortKey = allowedSort.includes(req.query.sort)
    ? req.query.sort
    : 'createdAt';
  // name sorts ascending (A→Z, expected for people); date and numeric sorts
  // descend (newest / largest first, expected for records).
  const sort = req.query.sort === 'name' ? { name: 1 } : { [sortKey]: -1 };

  const total = await Tenant.countDocuments(filter);
  const tenants = await Tenant.find(filter)
    .select('-idProof')
    .populate('room', 'roomNumber floor')
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Tenants retrieved',
    data: tenants,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

// Retrieve one tenant. Access rule (requireTenantSelfOrOwner) is applied
// at the route level before this handler runs.
exports.getTenant = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findOne({ _id: req.params.id, isDeleted: false })
    .select('-idProof')
    .populate('room', 'roomNumber floor')
    .lean();
  if (!tenant) throw new ApiError(404, 'Tenant not found');

  return res.status(200).json({
    success: true,
    message: 'Tenant retrieved',
    data: tenant,
  });
});

// Update a tenant and validate room capacity.
exports.updateTenant = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findOne({ _id: req.params.id, isDeleted: false });
  if (!tenant) throw new ApiError(404, 'Tenant not found');

  const oldRoom = tenant.room ? String(tenant.room) : null;
  const newRoom = req.body.room ? String(req.body.room) : oldRoom;

  if (req.body.room) {
    const roomRecord = await Room.findById(req.body.room);
    if (!roomRecord) throw new ApiError(404, 'Room not found');
    // Exclude self from the count so moving within the same room is allowed.
    const activeCount = await getActiveCount(req.body.room, tenant._id);
    if (activeCount >= roomRecord.capacity) {
      throw new ApiError(400, 'Room capacity exceeded');
    }
  }

  const allowed = [
    'name',
    'email',
    'phone',
    'room',
    'rentAmount',
    'securityDeposit',
    'emergencyContact',
    'status',
  ];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) tenant[field] = req.body[field];
  });

  await tenant.save();

  // Recompute occupancy for both rooms if the room changed.
  if (oldRoom && oldRoom !== newRoom) await syncRoomOccupancy(oldRoom);
  if (newRoom) await syncRoomOccupancy(newRoom);

  const updated = await Tenant.findById(tenant._id)
    .select('-idProof')
    .populate('room', 'roomNumber floor')
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Tenant updated',
    data: updated,
  });
});

// Soft-delete a tenant. The record is preserved (isDeleted=true, status='vacated')
// so rent and complaint history remains readable.
exports.deleteTenant = asyncHandler(async (req, res) => {
  const tenant = await Tenant.findOneAndUpdate(
    { _id: req.params.id, isDeleted: false },
    { isDeleted: true, status: 'vacated' },
    { new: true }
  );
  if (!tenant) throw new ApiError(404, 'Tenant not found');

  if (tenant.room) await syncRoomOccupancy(tenant.room);

  return res.status(200).json({
    success: true,
    message: 'Tenant deleted',
    data: tenant,
  });
});

// Store an ID proof from base64 data.
exports.uploadIdProof = asyncHandler(async (req, res) => {
  if (!req.body.base64Data || !req.body.fileName) {
    throw new ApiError(400, 'base64Data and fileName are required');
  }

  const tenant = await Tenant.findById(req.params.id);
  if (!tenant || tenant.isDeleted) throw new ApiError(404, 'Tenant not found');

  const buffer = Buffer.from(req.body.base64Data, 'base64');
  // path.basename strips any directory component from a client-supplied
  // name, preventing path traversal (../.., absolute paths, etc).
  const safeFileName = path.basename(req.body.fileName);
  const safeName = `${tenant._id}-${Date.now()}-${safeFileName}`;

  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  const absolutePath = path.join(UPLOAD_DIR, safeName);
  await fs.promises.writeFile(absolutePath, buffer);

  tenant.idProof = {
    fileName: req.body.fileName,
    mimeType: req.body.mimeType || 'application/octet-stream',
    size: buffer.length,
    storedPath: path.relative(PROJECT_ROOT, absolutePath),
  };
  await tenant.save();

  return res.status(200).json({
    success: true,
    message: 'ID proof uploaded',
    data: {
      fileName: req.body.fileName,
      mimeType: tenant.idProof.mimeType,
      size: tenant.idProof.size,
      storedPath: tenant.idProof.storedPath,
    },
  });
});
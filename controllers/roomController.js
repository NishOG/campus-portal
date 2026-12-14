const Room = require('../models/Room');
const Tenant = require('../models/Tenant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Create a room. Only fields a client may set are whitelisted —
// internal fields like isOccupied are server-controlled.
exports.createRoom = asyncHandler(async (req, res) => {
  const { roomNumber, floor, capacity, monthlyRent } = req.body;
  const room = await Room.create({
    roomNumber,
    floor,
    capacity,
    monthlyRent,
  });
  return res.status(201).json({
    success: true,
    message: 'Room created',
    data: room,
  });
});

// List rooms sorted by room number.
// Occupancy is computed from the tenants collection rather than read from
// a cached field, so it can never go stale.
exports.getRooms = asyncHandler(async (req, res) => {
  const rooms = await Room.aggregate([
    {
      $lookup: {
        from: 'tenants',
        let: { roomId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ['$room', '$$roomId'] },
              isDeleted: false,
            },
          },
          { $count: 'count' },
        ],
        as: 'occupancy',
      },
    },
    {
      $addFields: {
        occupiedCount: {
          $ifNull: [{ $arrayElemAt: ['$occupancy.count', 0] }, 0],
        },
      },
    },
    { $project: { occupancy: 0, __v: 0 } },
    { $sort: { roomNumber: 1 } },
  ]);

  return res.status(200).json({
    success: true,
    message: 'Rooms retrieved',
    data: rooms,
  });
});

// Retrieve one room.
exports.getRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id).lean();
  if (!room) throw new ApiError(404, 'Room not found');
  return res.status(200).json({
    success: true,
    message: 'Room retrieved',
    data: room,
  });
});

// Update a room. Only whitelisted fields are applied; undefined values are
// dropped so a partial update does not blank out other fields.
exports.updateRoom = asyncHandler(async (req, res) => {
  const { roomNumber, floor, capacity, monthlyRent } = req.body;
  const updates = { roomNumber, floor, capacity, monthlyRent };
  Object.keys(updates).forEach(
    (key) => updates[key] === undefined && delete updates[key]
  );

  const room = await Room.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!room) throw new ApiError(404, 'Room not found');
  return res.status(200).json({
    success: true,
    message: 'Room updated',
    data: room,
  });
});

// Delete a room. Refuse if any active tenant references it — otherwise the
// tenant.room field becomes a dangling reference.
exports.deleteRoom = asyncHandler(async (req, res) => {
  const activeTenants = await Tenant.countDocuments({
    room: req.params.id,
    isDeleted: false,
  });
  if (activeTenants > 0) {
    throw new ApiError(400, 'Cannot delete a room with active tenants');
  }

  const room = await Room.findByIdAndDelete(req.params.id);
  if (!room) throw new ApiError(404, 'Room not found');
  return res.status(200).json({
    success: true,
    message: 'Room deleted',
    data: room,
  });
});
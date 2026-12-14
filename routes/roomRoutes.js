const express = require('express');
const {
  createRoom,
  getRooms,
  getRoom,
  updateRoom,
  deleteRoom,
} = require('../controllers/roomController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

// Rooms are an owner-only resource. Tenants see their own room via
// GET /api/tenants/:id with populate('room'). No tenant needs a room endpoint.
// Validation for create/update is handled by the controller whitelist plus
// schema validators — no dedicated validator.

router.post('/', protect, authorize('owner'), createRoom);
router.get('/', protect, authorize('owner'), getRooms);
router.get('/:id', protect, authorize('owner'), getRoom);
router.put('/:id', protect, authorize('owner'), updateRoom);
router.delete('/:id', protect, authorize('owner'), deleteRoom);

module.exports = router;
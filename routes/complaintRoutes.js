const express = require('express');
const {
  createComplaint,
  getComplaints,
  getComplaint,
  updateComplaintStatus,
} = require('../controllers/complaintController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { requireSelfOrOwner } = require('../middleware/ownershipMiddleware');
const {
  validateComplaint,
  validateComplaintStatus,
} = require('../middleware/validateMiddleware');

const router = express.Router();

// Tenant creates a complaint — tenant is derived from req.user, never the body.
router.post(
  '/',
  protect,
  authorize('tenant'),
  validateComplaint,
  createComplaint
);

// List complaints — owner sees all, tenant sees own. Scoping is in the controller.
router.get('/', protect, getComplaints);

// Retrieve one complaint — Access rule: owner or the owning tenant.
router.get('/:id', protect, requireSelfOrOwner, getComplaint);

// Owner updates status — Data rule: resolution note required when resolving.
router.patch(
  '/:id/status',
  protect,
  authorize('owner'),
  validateComplaintStatus,
  updateComplaintStatus
);

module.exports = router;
const express = require('express');
const {
  createRent,
  getRent,
  getRentSummary,
  payRent,
} = require('../controllers/rentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateRent } = require('../middleware/validateMiddleware');

const router = express.Router();

// Create a monthly rent record. Owner only; validateRent enforces the Data
// rule (month format, amount > 0, tenant present, valid dueDate).
router.post('/', protect, authorize('owner'), validateRent, createRent);

// Owner-only aggregate summary. Defined before any ':id' route so the
// static segment is never captured by a dynamic segment.
router.get('/summary', protect, authorize('owner'), getRentSummary);

// List rent records. Both roles reach this; the controller scopes a tenant
// to their own records via Tenant.findOne({ user: req.user._id }).
router.get('/', protect, getRent);

// Mark a record as paid. No validator — the body is empty; the controller
// sets status, paidDate, and markedBy from the server side.
router.patch('/:id/pay', protect, authorize('owner'), payRent);

module.exports = router;
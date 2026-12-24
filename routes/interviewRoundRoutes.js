const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateRoundId,
  validateRoundCreate,
  validateRoundStatus,
} = require('../middleware/interviewRoundValidation');
const {
  listRounds,
  scheduleRound,
  updateRoundStatus,
} = require('../controllers/interviewRoundController');

const router = express.Router();

// Interview round listing is shared; scheduling and status changes require elevated roles.
router.get('/', protect, listRounds);
router.post(
  '/',
  protect,
  authorize('placement_officer', 'recruiter'),
  validateRoundCreate,
  scheduleRound
);
router.patch(
  '/:id/status',
  protect,
  authorize('placement_officer', 'recruiter'),
  validateRoundId,
  validateRoundStatus,
  updateRoundStatus
);

module.exports = router;

const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateDriveIdParam,
  validateEligibilityRule,
} = require('../middleware/eligibilityValidation');
const {
  upsertRule,
  getRuleByDrive,
} = require('../controllers/eligibilityController');

const router = express.Router();

// Placement officers and recruiters manage eligibility rules for drives.
router.put(
  '/',
  protect,
  authorize('placement_officer', 'recruiter'),
  validateEligibilityRule,
  upsertRule
);
router.get('/drive/:driveId', protect, validateDriveIdParam, getRuleByDrive);

module.exports = router;

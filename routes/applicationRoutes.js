const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateApplicationId,
  validateApplicationCreate,
  validateApplicationStatus,
} = require('../middleware/applicationValidation');
const {
  listApplications,
  applyToDrive,
  updateApplicationStatus,
  withdrawApplication,
  exportShortlistCsv,
} = require('../controllers/applicationController');

const router = express.Router();

// General application listing and creation endpoints.
router.get('/', protect, listApplications);
router.get(
  '/export/csv',
  protect,
  authorize('placement_officer', 'recruiter'),
  exportShortlistCsv
);
router.post('/', protect, validateApplicationCreate, applyToDrive);
router.patch(
  '/:id/status',
  protect,
  authorize('placement_officer', 'recruiter'),
  validateApplicationId,
  validateApplicationStatus,
  updateApplicationStatus
);
router.patch('/:id/withdraw', protect, validateApplicationId, withdrawApplication);

module.exports = router;

const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateDriveId,
  validateCreateDrive,
  validateUpdateDrive,
} = require('../middleware/jobDriveValidation');
const {
  listDrives,
  getDriveById,
  createDrive,
  updateDrive,
} = require('../controllers/jobDriveController');

const router = express.Router();

// All drive reads require authentication.
router.get('/', protect, listDrives);
router.get('/:id', protect, validateDriveId, getDriveById);

// Only placement officers and recruiters can create or update drives.
router.post(
  '/',
  protect,
  authorize('placement_officer', 'recruiter'),
  validateCreateDrive,
  createDrive
);
router.patch(
  '/:id',
  protect,
  authorize('placement_officer', 'recruiter'),
  validateDriveId,
  validateUpdateDrive,
  updateDrive
);

module.exports = router;

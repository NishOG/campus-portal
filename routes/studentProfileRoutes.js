const express = require('express');
const {
  createStudentProfile,
  deleteStudentProfile,
  getStudentProfile,
  getStudentProfiles,
  updateStudentProfile,
  uploadStudentResume,
} = require('../controllers/studentProfileController');
const { authorize, protect } = require('../middleware/authMiddleware');
const { requireStudentSelfOrOfficer } = require('../middleware/studentProfileAccess');
const {
  validatePdfContentType,
  validateProfileBody,
  validateStudentProfileQuery,
} = require('../middleware/studentProfileValidation');

const router = express.Router();

// Parse uploaded PDF resumes as raw data with a 5 MB size limit.
const parseResumePdf = express.raw({
  type: 'application/pdf',
  limit: '5mb',
});

// Students create profiles; officers can list profiles and filter them through query validation.
router.post('/', protect, authorize('student'), validateProfileBody, createStudentProfile);
router.get(
  '/',
  protect,
  authorize('placement_officer'),
  validateStudentProfileQuery,
  getStudentProfiles
);
router.post(
  '/:id/resume',
  protect,
  requireStudentSelfOrOfficer,
  validatePdfContentType,
  parseResumePdf,
  uploadStudentResume
);
router.get('/:id', protect, requireStudentSelfOrOfficer, getStudentProfile);
router.put(
  '/:id',
  protect,
  requireStudentSelfOrOfficer,
  validateProfileBody,
  updateStudentProfile
);
router.delete('/:id', protect, requireStudentSelfOrOfficer, deleteStudentProfile);

module.exports = router;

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
const parseResumePdf = express.raw({
  type: 'application/pdf',
  limit: '5mb',
});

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

const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validateCompanyId,
  validateCreateCompany,
  validateUpdateCompany,
} = require('../middleware/companyValidation');
const {
  listCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
} = require('../controllers/companyController');

const router = express.Router();

router.get('/', protect, listCompanies);
router.get('/:id', protect, validateCompanyId, getCompanyById);
router.post(
  '/',
  protect,
  authorize('placement_officer', 'recruiter'),
  validateCreateCompany,
  createCompany
);
router.patch(
  '/:id',
  protect,
  authorize('placement_officer', 'recruiter'),
  validateCompanyId,
  validateUpdateCompany,
  updateCompany
);
router.delete(
  '/:id',
  protect,
  authorize('placement_officer'),
  validateCompanyId,
  deleteCompany
);

module.exports = router;

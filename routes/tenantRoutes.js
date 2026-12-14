const express = require('express');
const {
  createTenant,
  getTenants,
  getTenant,
  updateTenant,
  deleteTenant,
  uploadIdProof,
} = require('../controllers/tenantController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { requireTenantSelfOrOwner } = require('../middleware/ownershipMiddleware');
const {
  validateTenant,
  validateTenantUpdate,
  validateIdProof,
} = require('../middleware/validateMiddleware');

const router = express.Router();

// Create a tenant. Owner only. Capacity Limit rule lives in the controller.
router.post('/', protect, authorize('owner'), validateTenant, createTenant);

// List tenants. Owner only. Search/filter/sort/pagination via query params in controller.
router.get('/', protect, authorize('owner'), getTenants);

// Retrieve one tenant. Owner or the owning tenant — Access rule.
router.get('/:id', protect, requireTenantSelfOrOwner, getTenant);

// Update a tenant. Owner only. validateTenantUpdate validates only fields present.
router.put('/:id', protect, authorize('owner'), validateTenantUpdate, updateTenant);

// Soft-delete a tenant. Owner only. Sets isDeleted:true, status:'vacated'.
router.delete('/:id', protect, authorize('owner'), deleteTenant);

// Upload an ID proof. Owner only.
router.post(
  '/:id/id-proof',
  protect,
  authorize('owner'),
  validateIdProof,
  uploadIdProof
);

module.exports = router;
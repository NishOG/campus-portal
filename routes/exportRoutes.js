const express = require('express');
const { exportTenantsCsv } = require('../controllers/exportController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

// Owner-only CSV export of every non-deleted tenant.
// No validator needed — GET has no body. No query filters accepted:
// the export is a full snapshot of the tenant collection.
router.get('/tenants.csv', protect, authorize('owner'), exportTenantsCsv);

module.exports = router;
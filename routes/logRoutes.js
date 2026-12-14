const express = require('express');
const { downloadErrorLog } = require('../controllers/logController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

// Owner-only streamed download of the error log.
// The log contains request URLs with internal ids and, in development,
// stack traces — so access is owner-only.
router.get('/error', protect, authorize('owner'), downloadErrorLog);

module.exports = router;
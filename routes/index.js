const express = require('express');
const authRoutes = require('./authRoutes');
const tenantRoutes = require('./tenantRoutes');
const roomRoutes = require('./roomRoutes');
const rentRoutes = require('./rentRoutes');
const complaintRoutes = require('./complaintRoutes');
const exportRoutes = require('./exportRoutes');
const logRoutes = require('./logRoutes');

const router = express.Router();

// Liveness check — no auth, no DB query, returns 200 immediately.
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'RentEase API is running',
    data: { uptime: process.uptime() },
  });
});

router.use('/auth', authRoutes);
router.use('/tenants', tenantRoutes);
router.use('/rooms', roomRoutes);
router.use('/rent', rentRoutes);
router.use('/complaints', complaintRoutes);
router.use('/export', exportRoutes);
router.use('/logs', logRoutes);

module.exports = router;
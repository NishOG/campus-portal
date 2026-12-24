const express = require('express');

// Feature route modules used to organize the API by domain.
const authRoutes = require('./authRoutes');
const studentProfileRoutes = require('./studentProfileRoutes');
const companyRoutes = require('./companyRoutes');
const jobDriveRoutes = require('./jobDriveRoutes');
const eligibilityRoutes = require('./eligibilityRoutes');
const applicationRoutes = require('./applicationRoutes');
const interviewRoundRoutes = require('./interviewRoundRoutes');

const router = express.Router();

// Lightweight health check for confirming that the API service is running.
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Campus Placement Portal API is running',
    data: { uptime: process.uptime() },
  });
});

// Mount each domain's routes under a dedicated API path.
router.use('/auth', authRoutes);
router.use('/students', studentProfileRoutes);
router.use('/companies', companyRoutes);
router.use('/drives', jobDriveRoutes);
router.use('/eligibility', eligibilityRoutes);
router.use('/applications', applicationRoutes);
router.use('/rounds', interviewRoundRoutes);

module.exports = router;

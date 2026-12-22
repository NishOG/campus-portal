const express = require('express');
const authRoutes = require('./authRoutes');
const studentProfileRoutes = require('./studentProfileRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Campus Placement Portal API is running',
    data: { uptime: process.uptime() },
  });
});

router.use('/auth', authRoutes);
router.use('/students', studentProfileRoutes);

module.exports = router;

const express = require('express');
const {
  createRecruiter,
  getCurrentUser,
  login,
  registerStudent,
} = require('../controllers/authController');
const { authorize, protect } = require('../middleware/authMiddleware');
const {
  validateLogin,
  validateRecruiter,
  validateStudentRegistration,
} = require('../middleware/authValidation');

const router = express.Router();

router.post('/register', validateStudentRegistration, registerStudent);
router.post('/login', validateLogin, login);
router.get('/me', protect, getCurrentUser);
router.post(
  '/recruiters',
  protect,
  authorize('placement_officer'),
  validateRecruiter,
  createRecruiter
);

module.exports = router;

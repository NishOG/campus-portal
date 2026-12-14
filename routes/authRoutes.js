const express = require('express');
const { register } = require('../controllers/registerController');
const { login, me } = require('../controllers/loginController');
const { protect } = require('../middleware/authMiddleware');
const { validateRegister, validateLogin } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.get('/me', protect, me);

module.exports = router;
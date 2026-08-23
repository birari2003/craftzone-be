const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateRegister, validateSellerRegister, validateLogin } = require('../middleware/validationMiddleware');
const { authMiddleware } = require('../middleware/authMiddleware');

router.post('/register', validateRegister, authController.register);
router.post('/register-seller', validateSellerRegister, authController.registerSeller);
router.post('/login', validateLogin, authController.login);
router.get('/me', authMiddleware, authController.me);
router.post('/change-password', authMiddleware, authController.changePassword);

module.exports = router;

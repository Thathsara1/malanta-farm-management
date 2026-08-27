const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.post('/login', authController.login);
router.post('/register', verifyToken, authorizeRoles('admin'), authController.register); // only admin creates users
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.get('/me', verifyToken, authController.getProfile);
router.put('/change-password', verifyToken, authController.changePassword);
router.get('/users', verifyToken, authorizeRoles('admin'), authController.getAllUsers);
router.put('/users/:id/status', verifyToken, authorizeRoles('admin'), authController.updateUserStatus);
router.post('/logout', verifyToken, authController.logout);

module.exports = router;

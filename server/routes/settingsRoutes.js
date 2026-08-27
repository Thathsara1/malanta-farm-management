const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', settingsController.getSettings);
router.put('/commission-rate', authorizeRoles('admin', 'manager'), settingsController.updateCommissionRate);

module.exports = router;

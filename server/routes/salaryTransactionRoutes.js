const express = require('express');
const router = express.Router();
const salaryTransactionController = require('../controllers/salaryTransactionController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', salaryTransactionController.getAll);
router.get('/summary', salaryTransactionController.getMonthSummary);
router.post('/', authorizeRoles('admin', 'manager'), salaryTransactionController.create);
router.delete('/:id', authorizeRoles('admin', 'manager'), salaryTransactionController.remove);

module.exports = router;

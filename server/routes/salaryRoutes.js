const express = require('express');
const router = express.Router();
const salaryController = require('../controllers/salaryController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', salaryController.getAll);
router.get('/employee/:employeeId', salaryController.getByEmployee);
router.get('/:id', salaryController.getById);
router.post('/', authorizeRoles('admin', 'manager'), salaryController.create);
router.put('/:id/pay', authorizeRoles('admin', 'manager'), salaryController.markPaid);
router.delete('/:id', authorizeRoles('admin'), salaryController.remove);

module.exports = router;

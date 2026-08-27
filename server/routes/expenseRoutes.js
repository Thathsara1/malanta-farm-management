const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(verifyToken);

router.get('/', expenseController.getAll);
router.get('/:id', expenseController.getById);
router.post('/', authorizeRoles('admin', 'manager', 'bookkeeper'), upload.single('receipt'), expenseController.create);
router.put('/:id', authorizeRoles('admin', 'manager', 'bookkeeper'), upload.single('receipt'), expenseController.update);
router.delete('/:id', authorizeRoles('admin'), expenseController.remove);

module.exports = router;

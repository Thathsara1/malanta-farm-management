const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', shopController.getAll);
router.get('/search', shopController.search);
router.get('/:id', shopController.getById);
router.get('/:id/ledger', shopController.getLedger);
router.put('/:id/assign-employee', authorizeRoles('admin', 'manager'), shopController.assignEmployee);
router.post('/', authorizeRoles('admin', 'manager', 'bookkeeper'), shopController.create);
router.put('/:id', authorizeRoles('admin', 'manager', 'bookkeeper'), shopController.update);
router.delete('/:id', authorizeRoles('admin'), shopController.remove);

module.exports = router;

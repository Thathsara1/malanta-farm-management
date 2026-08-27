const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/deliveryController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', deliveryController.getAll);
router.get('/search', deliveryController.search);
router.get('/daily-summary', deliveryController.getDailySummary);
router.get('/:id', deliveryController.getById);
router.get('/:id/payments', deliveryController.getPayments);
router.post('/:id/payments', authorizeRoles('admin', 'manager', 'bookkeeper'), deliveryController.addPayment);
router.delete('/:id/payments/:paymentId', authorizeRoles('admin', 'manager'), deliveryController.removePayment);
router.post('/', authorizeRoles('admin', 'manager', 'bookkeeper'), deliveryController.create);
router.put('/:id', authorizeRoles('admin', 'manager', 'bookkeeper'), deliveryController.update);
router.delete('/:id', authorizeRoles('admin'), deliveryController.remove);

module.exports = router;

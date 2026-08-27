const express = require('express');
const router = express.Router();
const myShopController = require('../controllers/myShopController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', myShopController.getAll);
router.get('/summary', myShopController.getSummary);
router.post('/', authorizeRoles('admin', 'manager', 'bookkeeper'), myShopController.create);
router.put('/:id', authorizeRoles('admin', 'manager', 'bookkeeper'), myShopController.update);
router.delete('/:id', authorizeRoles('admin'), myShopController.remove);

module.exports = router;

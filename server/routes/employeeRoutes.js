const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(verifyToken);

router.get('/', employeeController.getAll);
router.get('/search', employeeController.search);
router.get('/:id', employeeController.getById);
router.post('/', authorizeRoles('admin', 'manager'), upload.single('photo'), employeeController.create);
router.put('/:id', authorizeRoles('admin', 'manager'), upload.single('photo'), employeeController.update);
router.delete('/:id', authorizeRoles('admin'), employeeController.remove);

module.exports = router;

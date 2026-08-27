const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

// GET /api/reports/sales?dateFrom=2026-01-01&dateTo=2026-01-31&format=pdf
router.get('/:type', reportController.generateReport);

module.exports = router;

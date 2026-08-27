const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

router.get('/summary', dashboardController.getSummary);
router.get('/charts', dashboardController.getChartData);

module.exports = router;

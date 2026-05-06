const express = require('express');
const router = express.Router();
const {
  getSummary, getTrends, getReportStats, getHeatmapData
} = require('../controllers/analytics.controller');
const { authMiddleware, roleGuard } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.get('/summary',  authMiddleware, roleGuard('admin'), asyncHandler(getSummary));
router.get('/trends',   authMiddleware, roleGuard('admin'), asyncHandler(getTrends));
router.get('/reports',  authMiddleware, roleGuard('admin'), asyncHandler(getReportStats));
router.get('/heatmap',  authMiddleware, roleGuard('admin'), asyncHandler(getHeatmapData));

module.exports = router;

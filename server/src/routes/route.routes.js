const express = require('express');
const router = express.Router();
const {
  planRoutes, getRoutes, getRoute, updateRouteStatus, completeRouteStop
} = require('../controllers/route.controller');
const { authMiddleware, roleGuard } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.post('/plan',       authMiddleware, roleGuard('admin'), asyncHandler(planRoutes));
router.get('/',            authMiddleware, roleGuard('admin', 'operator'), asyncHandler(getRoutes));
router.get('/:id',         authMiddleware, asyncHandler(getRoute));
router.put('/:id/status',  authMiddleware, roleGuard('admin', 'operator'), asyncHandler(updateRouteStatus));
router.put('/:id/stops/:order/complete', authMiddleware, roleGuard('admin', 'operator'), asyncHandler(completeRouteStop));

module.exports = router;

const express = require('express');
const router = express.Router();
const {
  getNotifications, markAsRead, markAllAsRead
} = require('../controllers/notification.controller');
const { authMiddleware } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.get('/',             authMiddleware, asyncHandler(getNotifications));
router.put('/read-all',     authMiddleware, asyncHandler(markAllAsRead));
router.put('/:id/read',     authMiddleware, asyncHandler(markAsRead));

module.exports = router;

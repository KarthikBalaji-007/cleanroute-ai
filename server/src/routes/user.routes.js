const express = require('express');
const router = express.Router();
const { getMe, updateMe, getAllUsers } = require('../controllers/user.controller');
const { authMiddleware, roleGuard } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.get('/me', authMiddleware, asyncHandler(getMe));
router.put('/me', authMiddleware, asyncHandler(updateMe));
router.get('/', authMiddleware, roleGuard('admin'), asyncHandler(getAllUsers));

module.exports = router;

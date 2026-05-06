const express = require('express');
const router = express.Router();
const {
  getBins, getBin, createBin, updateBin, deleteBin, getBinHistory, collectBin
} = require('../controllers/bin.controller');
const { authMiddleware, roleGuard } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.get('/',       authMiddleware, asyncHandler(getBins));
router.get('/:id',    authMiddleware, asyncHandler(getBin));
router.post('/',      authMiddleware, roleGuard('admin'), asyncHandler(createBin));
router.put('/:id',    authMiddleware, roleGuard('admin'), asyncHandler(updateBin));
router.delete('/:id', authMiddleware, roleGuard('admin'), asyncHandler(deleteBin));
router.get('/:id/history', authMiddleware, roleGuard('admin', 'operator'), asyncHandler(getBinHistory));
router.post('/:id/collect', authMiddleware, roleGuard('admin', 'operator'), asyncHandler(collectBin));

module.exports = router;

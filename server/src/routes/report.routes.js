const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { uploadsDir } = require('../config/uploads');
const {
  createReport, getReports, getMyReports, getReport, updateReportStatus
} = require('../controllers/report.controller');
const { authMiddleware, roleGuard } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');

const resolvedUploadsDir = path.resolve(uploadsDir);
const allowedMimeTypes = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const targetDir = path.resolve(uploadsDir);
    if (!targetDir.startsWith(resolvedUploadsDir)) {
      return cb(Object.assign(new Error('Invalid upload path.'), { statusCode: 500 }));
    }
    fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename: (req, file, cb) => {
    const ext = allowedMimeTypes[file.mimetype];
    const suffix = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    cb(null, `report-${suffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const expectedExt = allowedMimeTypes[file.mimetype];
    const validExtension = expectedExt === '.jpg'
      ? ['.jpg', '.jpeg'].includes(ext)
      : ext === expectedExt;

    if (expectedExt && validExtension) {
      cb(null, true);
    } else {
      logger.warn('Upload rejected', {
        originalName: file.originalname,
        mimetype: file.mimetype
      });
      cb(Object.assign(new Error('Only image files are allowed: jpeg, jpg, png, webp, or gif.'), { statusCode: 400 }));
    }
  }
});

router.post('/',          authMiddleware, upload.array('images', 3), asyncHandler(createReport));
router.get('/',           authMiddleware, roleGuard('admin'), asyncHandler(getReports));
router.get('/mine',       authMiddleware, asyncHandler(getMyReports));
router.get('/:id',        authMiddleware, asyncHandler(getReport));
router.put('/:id/status', authMiddleware, roleGuard('admin'), asyncHandler(updateReportStatus));

module.exports = router;

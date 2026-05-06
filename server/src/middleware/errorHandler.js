const logger = require('../utils/logger');

function getStatusCode(err) {
  if (err.statusCode) return err.statusCode;
  if (err.status) return err.status;
  if (err.name === 'ValidationError' || err.name === 'CastError') return 400;
  if (err.code === 11000) return 409;
  if (err.code && String(err.code).startsWith('LIMIT_')) return 400;
  return 500;
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

const errorHandler = (err, req, res, next) => {
  const statusCode = getStatusCode(err);
  const exposeDetails = process.env.NODE_ENV !== 'production' || statusCode < 500;

  logger.error('API error', {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    errorMessage: err.message,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack
  });

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: messages
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({
      success: false,
      error: `Duplicate value for field: ${field}`
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: `Invalid ID format: ${err.value}`
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      error: 'File too large. Maximum size is 5MB.'
    });
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      error: 'Too many uploaded files. Maximum is 3 images.'
    });
  }

  res.status(statusCode).json({
    success: false,
    error: exposeDetails ? (err.message || 'Request failed') : 'Internal server error'
  });
};

module.exports = { errorHandler, notFoundHandler };

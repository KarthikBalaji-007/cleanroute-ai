const logger = require('../utils/logger');

const requiredEnv = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL', 'ROUTE_ENGINE_URL'];

function validateEnv() {
  const missing = requiredEnv.filter((key) => !process.env[key] || !String(process.env[key]).trim());

  if (missing.length > 0) {
    const message = `Missing required environment variables: ${missing.join(', ')}`;
    logger.error('Environment validation failed', { missing });
    throw new Error(message);
  }

  logger.info('Environment validation passed', {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: process.env.PORT || '5000'
  });
}

module.exports = { validateEnv };

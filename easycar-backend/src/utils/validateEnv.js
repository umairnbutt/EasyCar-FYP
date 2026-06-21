/**
 * Environment Variable Validation
 * Called on startup to ensure all required vars are present.
 */
const { logger } = require('./logger');

const requiredVars = ['MONGO_URI', 'JWT_SECRET'];

const validateEnv = () => {
  const missing = [];

  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  if (missing.length > 0) {
    logger.error(`Missing required environment variables: ${missing.join(', ')}`);
    logger.error('Please check your .env file.');
    process.exit(1);
  }

  logger.success('Environment variables validated');
};

module.exports = validateEnv;

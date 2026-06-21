/**
 * Custom Logger Utility
 * Provides timestamped, colored console output.
 */

const getTimestamp = () => {
  return new Date().toISOString().replace('T', ' ').substring(0, 19);
};

const logger = {
  info: (message) => {
    console.log(`[${getTimestamp()}] ℹ️  ${message}`);
  },
  success: (message) => {
    console.log(`[${getTimestamp()}] ✅ ${message}`);
  },
  warn: (message) => {
    console.warn(`[${getTimestamp()}] ⚠️  ${message}`);
  },
  error: (message) => {
    console.error(`[${getTimestamp()}] ❌ ${message}`);
  },
  debug: (message) => {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[${getTimestamp()}] 🔍 ${message}`);
    }
  },
  request: (method, url, status, duration) => {
    const color = status >= 500 ? '❌' : status >= 400 ? '⚠️ ' : '✅';
    console.log(`[${getTimestamp()}] ${color} ${method} ${url} ${status} ${duration}ms`);
  },
};

/**
 * Morgan format for HTTP request logging
 * Uses 'dev' format in development, 'combined' in production
 */
const getMorganFormat = () => {
  return process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
};

module.exports = { logger, getMorganFormat };

/**
 * Simple In-Memory Rate Limiter
 * No external dependency needed — suitable for single-server deployments.
 */

/**
 * Create a rate limiter middleware
 * @param {number} windowMs - Time window in milliseconds
 * @param {number} maxRequests - Maximum requests per window per IP
 * @param {string} message - Error message when limit exceeded
 */
const createRateLimiter = (windowMs = 15 * 60 * 1000, maxRequests = 100, message = 'Too many requests, please try again later.') => {
  const requests = new Map();

  // Clean up expired entries every minute
  setInterval(() => {
    const now = Date.now();
    for (const [key, data] of requests) {
      if (now - data.startTime > windowMs) {
        requests.delete(key);
      }
    }
  }, 60 * 1000);

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();

    if (!requests.has(ip)) {
      requests.set(ip, { count: 1, startTime: now });
      return next();
    }

    const data = requests.get(ip);

    // Reset window if expired
    if (now - data.startTime > windowMs) {
      requests.set(ip, { count: 1, startTime: now });
      return next();
    }

    // Increment count
    data.count++;

    if (data.count > maxRequests) {
      return res.status(429).json({
        success: false,
        message,
      });
    }

    next();
  };
};

// Default rate limiter: 100 requests per 15 minutes
const apiLimiter = createRateLimiter(15 * 60 * 1000, 100);

// Stricter rate limiter for auth routes: 20 requests per 15 minutes
const authLimiter = createRateLimiter(15 * 60 * 1000, 20, 'Too many authentication attempts, please try again later.');

module.exports = { createRateLimiter, apiLimiter, authLimiter };

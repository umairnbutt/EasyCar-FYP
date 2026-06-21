/**
 * ML Service Client
 * Communicates with the Python FastAPI ML microservice via REST.
 * Includes retry logic, caching, and rule-based fallback.
 */
const config = require('../../config');
const { logger } = require('../../utils/logger');

// Simple in-memory cache for ML results (5 minute TTL)
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

const cleanCache = () => {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now - entry.timestamp > CACHE_TTL) cache.delete(key);
  }
};
setInterval(cleanCache, 60 * 1000);

/**
 * Call the ML service /predict endpoint
 * @param {Object} features - Extracted feature vector
 * @returns {Object} ML prediction results
 */
const predict = async (features) => {
  // Check cache
  const cacheKey = JSON.stringify(features);
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    logger.debug('ML prediction served from cache');
    return cached.data;
  }

  const url = `${config.mlServiceUrl}/predict`;
  const maxRetries = 2;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': config.mlApiKey,
        },
        body: JSON.stringify({ features }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`ML service error ${response.status}: ${errText}`);
      }

      const data = await response.json();

      // Validate response structure
      if (!data.risk_level || data.predicted_health_score == null) {
        throw new Error('Invalid ML response structure');
      }

      const result = {
        riskLevel: data.risk_level,
        predictedFailure: data.predicted_failure || 'None',
        maintenanceRequired: data.maintenance_required || false,
        predictedHealthScore: data.predicted_health_score,
        confidenceScore: data.confidence_score || 0,
      };

      // Cache the result
      cache.set(cacheKey, { data: result, timestamp: Date.now() });

      logger.info(`ML prediction received: risk=${result.riskLevel}, health=${result.predictedHealthScore}`);
      return result;
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 500;
        logger.warn(`ML service attempt ${attempt + 1} failed, retrying in ${delay}ms: ${err.message}`);
        await new Promise((r) => setTimeout(r, delay));
      }
    }
  }

  logger.error(`ML service failed after ${maxRetries + 1} attempts: ${lastError?.message}`);
  return null; // Caller should fallback to rule-based
};

/**
 * Check if ML service is healthy
 */
const checkHealth = async () => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(`${config.mlServiceUrl}/health`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return response.ok;
  } catch {
    return false;
  }
};

module.exports = { predict, checkHealth };

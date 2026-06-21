/**
 * Centralized Configuration
 * All environment variables are read and validated here.
 */
const dotenv = require('dotenv');

// Load .env from the backend root (one level up from src/)
dotenv.config({ path: require('path').resolve(__dirname, '../../.env') });

const config = {
  // Server
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',

  // Database
  mongoUri: process.env.MONGO_URI,

  // JWT
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || '*',

  // Rate Limiting
  rateLimitWindowMs: 15 * 60 * 1000, // 15 minutes
  rateLimitMax: 100, // requests per window
  authRateLimitMax: 20, // stricter for auth routes

  // ML Service
  mlServiceUrl: process.env.ML_SERVICE_URL || 'http://localhost:8000',
  mlApiKey: process.env.ML_API_KEY || 'easycar_ml_secret_key_2026',

  // LLM Provider
  llmProvider: process.env.LLM_PROVIDER || 'groq',
  groqApiKey: process.env.GROQ_API_KEY || '',
  openrouterApiKey: process.env.OPENROUTER_API_KEY || '',
  hfApiKey: process.env.HF_API_KEY || '',

  // AI Rate Limiting
  aiRateLimitMax: parseInt(process.env.AI_RATE_LIMIT_MAX, 10) || 30,
  aiRateLimitWindowMs: parseInt(process.env.AI_RATE_LIMIT_WINDOW_MS, 10) || 900000,

  // AI Customization Studio
  aiImageProvider: process.env.AI_IMAGE_PROVIDER || 'pollinations',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  stabilityApiKey: process.env.STABILITY_API_KEY || '',

  // Cloudinary
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',

  // Google Maps
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
};

module.exports = config;

/**
 * Express Application Configuration
 * Configures middleware, routes, and error handling.
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const config = require('./config');
const { getMorganFormat } = require('./utils/logger');
const { globalErrorHandler } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');

// Initialize Express
const app = express();

// ========================
// Security Middleware
// ========================
app.use(helmet());

// ========================
// CORS Configuration
// ========================
app.use(cors({
  origin: config.corsOrigin,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// ========================
// Body Parsers
// ========================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ========================
// Request Logging
// ========================
app.use(morgan(getMorganFormat()));

// ========================
// Rate Limiting
// ========================
app.use('/api', apiLimiter);

// ========================
// Health Check Route
// ========================
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus = dbState === 1 ? 'connected' : dbState === 2 ? 'connecting' : 'not connected';
  res.status(200).json({
    success: true,
    status: 'Backend running successfully',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
    uptime: `${Math.floor(process.uptime())}s`,
    version: '4.0.0',
    features: ['ai-chat', 'ml-predictions', 'obd-diagnostics', 'analytics', 'workshop-management', 'dual-role', 'real-time-notifications', 'ai-customization'],
  });
});

// Root Route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to EasyCar AI Platform API',
    version: '3.0.0',
    health: '/api/health',
    documentation: {
      auth: '/api/auth',
      users: '/api/users',
      vehicles: '/api/vehicles',
      diagnostics: '/api/diagnostics',
      bookings: '/api/bookings',
      workshops: '/api/workshops',
      notifications: '/api/notifications',
      ai: '/api/ai',
      analytics: '/api/analytics',
    },
  });
});

// API Root Route
app.get('/api', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus = dbState === 1 ? 'connected' : dbState === 2 ? 'connecting' : 'not connected';
  res.status(200).json({
    success: true,
    message: 'EasyCar AI Platform v4.0 — Dual-Role Automotive Service Ecosystem',
    database: dbStatus,
    uptime: `${Math.floor(process.uptime())}s`,
    endpoints: {
      health: 'GET /api/health',
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      me: 'GET /api/auth/me',
      vehicles: 'GET /api/vehicles/my',
      diagnostics: 'POST /api/diagnostics',
      diagnosticsLatest: 'GET /api/diagnostics/latest',
      bookings: 'GET /api/bookings',
      workshops: 'GET /api/workshops',
      notifications: 'GET /api/notifications',
      aiChat: 'POST /api/ai/chat',
      aiAnalysis: 'GET /api/ai/analysis/:vehicleId',
      customization: 'GET /api/customization',
      analytics: 'GET /api/analytics/*',
    },
  });
});

// ========================
// API Route Mounts
// ========================
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/users', require('./modules/users/user.routes'));
app.use('/api/vehicles', require('./modules/vehicles/vehicle.routes'));
app.use('/api/workshops', require('./modules/workshops/workshop.routes'));
app.use('/api/bookings', require('./modules/bookings/booking.routes'));
app.use('/api/favorites', require('./modules/favorites/favorite.routes'));
app.use('/api/diagnostics', require('./modules/diagnostics/diagnostic.routes'));
app.use('/api/analytics', require('./modules/analytics/analytics.routes'));
app.use('/api/notifications', require('./modules/notifications/notification.routes'));
app.use('/api/customization', require('./modules/customization/customization.routes'));
app.use('/api/ai', require('./modules/ai/ai.routes'));

// ========================
// 404 Handler
// ========================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// ========================
// Global Error Handler
// ========================
app.use(globalErrorHandler);

module.exports = app;

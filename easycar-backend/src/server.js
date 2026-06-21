/**
 * EasyCar AI Platform — Server Entry Point
 * Connects to MongoDB, checks ML service, starts HTTP server with Socket.IO.
 */
const http = require('http');
const config = require('./config');
const { logger } = require('./utils/logger');
const validateEnv = require('./utils/validateEnv');
const connectDB = require('./config/db');
const app = require('./app');
const { initSocket } = require('./config/socket');
const { setIO } = require('./modules/notifications/notification.service');

// Validate environment variables
validateEnv();

const startServer = async () => {
  try {
    const isDbConnected = await connectDB();

    // Check ML service availability
    let mlAvailable = false;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const mlRes = await fetch(`${config.mlServiceUrl}/health`, { signal: controller.signal });
      clearTimeout(timeout);
      mlAvailable = mlRes.ok;
    } catch { mlAvailable = false; }

    // Create HTTP server and attach Socket.IO
    const httpServer = http.createServer(app);
    const io = initSocket(httpServer);

    // Pass Socket.IO to notification service for real-time push
    setIO(io);

    httpServer.listen(config.port, '0.0.0.0', () => {
      console.log('');
      console.log('🚀 EasyCar AI Platform v4.0 — Dual-Role Edition');
      console.log(`   ├─ Port: ${config.port}`);
      console.log(`   ├─ Mode: ${config.nodeEnv}`);
      console.log(`   ├─ Database: ${isDbConnected ? '✅ Connected' : '⚠️  Not connected'}`);
      console.log(`   ├─ ML Service: ${mlAvailable ? '✅ Connected' : '⚠️  Not running (rule-based fallback active)'}`);
      console.log(`   ├─ Socket.IO: ✅ Ready`);
      console.log(`   ├─ Cloudinary: ${config.cloudinaryCloudName ? '✅ Configured' : '⚠️  Not configured'}`);
      console.log(`   ├─ LLM Provider: ${config.llmProvider} ${config.groqApiKey ? '✅' : '⚠️  No API key'}`);
      console.log(`   ├─ Health: http://localhost:${config.port}/api/health`);
      console.log(`   └─ Time: ${new Date().toLocaleString()}`);
      console.log('');
      console.log('   📋 API Routes:');
      console.log('   ├─ POST   /api/auth/register');
      console.log('   ├─ POST   /api/auth/login');
      console.log('   ├─ POST   /api/auth/select-role          (NEW)');
      console.log('   ├─ GET    /api/auth/me');
      console.log('   ├─ GET    /api/vehicles/my');
      console.log('   ├─ POST   /api/diagnostics');
      console.log('   ├─ GET    /api/diagnostics/latest');
      console.log('   ├─ GET    /api/bookings');
      console.log('   ├─ POST   /api/bookings');
      console.log('   ├─ GET    /api/workshops');
      console.log('   ├─ POST   /api/workshops/setup            (Workshop Owner)');
      console.log('   ├─ GET    /api/workshops/my/profile       (Workshop Owner)');
      console.log('   ├─ POST   /api/workshops/my/services      (Workshop Owner)');
      console.log('   ├─ GET    /api/workshops/my/bookings      (Workshop Owner)');
      console.log('   ├─ GET    /api/workshops/my/analytics     (Workshop Owner)');
      console.log('   ├─ PUT    /api/workshops/my/schedule      (Workshop Owner)');
      console.log('   ├─ GET    /api/notifications');
      console.log('   ├─ POST   /api/ai/chat');
      console.log('   ├─ GET    /api/ai/analysis/:vehicleId');
      console.log('   └─ GET    /api/analytics/*');
      console.log('');
    });

    // Graceful shutdown
    const gracefulShutdown = (signal) => {
      logger.info(`${signal} received. Shutting down gracefully...`);
      httpServer.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
      });
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down.');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => {
  logger.error(`Unhandled Promise Rejection: ${err.message || err}`);
  if (process.env.NODE_ENV !== 'production') console.error(err);
});

process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  console.error(err);
  process.exit(1);
});

startServer();

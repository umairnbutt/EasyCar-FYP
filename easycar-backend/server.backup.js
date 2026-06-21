const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Initialize Express
const app = express();

// ========================
// Middleware
// ========================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: '*', // Allow all origins for development
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(helmet());
app.use(morgan('dev'));

// ========================
// Routes
// ========================

// Health Check Route
const mongoose = require('mongoose');
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const dbStatus = dbState === 1 ? 'connected' : dbState === 2 ? 'connecting' : 'not connected';
  res.status(200).json({
    status: 'Backend running successfully',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    uptime: `${Math.floor(process.uptime())}s`,
  });
});

// Root Route
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to EasyCar API',
    version: '1.0.0',
    health: '/api/health',
  });
});

// ========================
// Future Route Mounts
// ========================
// app.use('/api/auth', require('./routes/authRoutes'));
// app.use('/api/vehicles', require('./routes/vehicleRoutes'));
// app.use('/api/diagnostics', require('./routes/diagnosticRoutes'));
// app.use('/api/services', require('./routes/serviceRoutes'));

// ========================
// 404 Handler
// ========================
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// ========================
// Error Handler
// ========================
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
});

// ========================
// Start Server
// ========================
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB (non-blocking — server starts even if DB fails)
    const isDbConnected = await connectDB();

    // Start listening
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n🚀 EasyCar Backend Server`);
      console.log(`   ├─ Port: ${PORT}`);
      console.log(`   ├─ Mode: ${process.env.NODE_ENV || 'development'}`);
      console.log(`   ├─ Database: ${isDbConnected ? '✅ Connected' : '⚠️  Not connected'}`);
      console.log(`   ├─ Health: http://localhost:${PORT}/api/health`);
      console.log(`   └─ Time: ${new Date().toLocaleString()}\n`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();


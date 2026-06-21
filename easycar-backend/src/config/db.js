const mongoose = require('mongoose');
const { logger } = require('../utils/logger');

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    // Check if MONGO_URI is configured
    if (!mongoURI || mongoURI.includes('<username>') || mongoURI.includes('<password>')) {
      logger.warn('MongoDB URI not configured yet!');
      logger.warn('Please update MONGO_URI in .env with your Atlas connection string.');
      logger.warn('Server will continue running without database connection.');
      return false;
    }

    const conn = await mongoose.connect(mongoURI);

    logger.success(`MongoDB Connected: ${conn.connection.host}`);
    logger.info(`Database: ${conn.connection.name}`);
    return true;
  } catch (error) {
    logger.error(`MongoDB Connection Error: ${error.message}`);
    logger.warn('Server will continue running without database connection.');
    return false;
  }
};

module.exports = connectDB;

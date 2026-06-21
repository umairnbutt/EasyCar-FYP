const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    // Check if MONGO_URI is configured
    if (!mongoURI || mongoURI.includes('<username>') || mongoURI.includes('<password>')) {
      console.warn('⚠️  MongoDB URI not configured yet!');
      console.warn('   Please update MONGO_URI in .env with your Atlas connection string.');
      console.warn('   Server will continue running without database connection.');
      console.warn('   See setup instructions in the walkthrough document.\n');
      return false;
    }

    const conn = await mongoose.connect(mongoURI);

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📦 Database: ${conn.connection.name}`);
    return true;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.warn('   Server will continue running without database connection.');
    console.warn('   Please check your MONGO_URI in .env file.\n');
    return false;
  }
};

module.exports = connectDB;

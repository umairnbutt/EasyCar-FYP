const mongoose = require('mongoose');

const uri = "mongodb+srv://buttumair290_db_user:Umair403@cluster0.zywbuis.mongodb.net/?appName=Cluster0";

async function testConnection() {
  console.log("Attempting to connect to MongoDB...");
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000 // fail quickly
    });
    console.log("SUCCESS! Connected to MongoDB Atlas.");
    process.exit(0);
  } catch (err) {
    console.error("FAILED TO CONNECT:");
    console.error(err.message);
    process.exit(1);
  }
}

testConnection();

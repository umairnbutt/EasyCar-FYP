const mongoose = require('mongoose');

const cloudUri = 'mongodb://easycar_admin:easycaradmin@ac-sn32h70-shard-00-00.a1bnjn7.mongodb.net:27017,ac-sn32h70-shard-00-01.a1bnjn7.mongodb.net:27017,ac-sn32h70-shard-00-02.a1bnjn7.mongodb.net:27017/easycar?ssl=true&authSource=admin&retryWrites=true&w=majority&appName=EasyCar';
const localUri = 'mongodb://127.0.0.1:27017/easycar_local';

async function syncDb() {
  try {
    console.log('Connecting to cloud DB...');
    const cloudConn = await mongoose.createConnection(cloudUri).asPromise();
    console.log('Connected to cloud.');
    
    console.log('Connecting to local DB...');
    const localConn = await mongoose.createConnection(localUri).asPromise();
    console.log('Connected to local.');
    
    const collections = await cloudConn.db.listCollections().toArray();
    for (let c of collections) {
      const name = c.name;
      console.log(`Copying collection: ${name}`);
      const data = await cloudConn.db.collection(name).find({}).toArray();
      if (data.length > 0) {
        await localConn.db.collection(name).deleteMany({});
        await localConn.db.collection(name).insertMany(data);
        console.log(`Copied ${data.length} documents.`);
      }
    }
    
    console.log('Sync complete!');
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

syncDb();

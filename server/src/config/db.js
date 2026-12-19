const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

async function connectDB(options = {}) {
  const useInMemory = options.useInMemory ?? env.useInMemoryDb;
  const mongoUri = options.mongoUri || env.mongoUri;

  mongoose.set('strictQuery', true);

  if (useInMemory) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    console.log('[DB] Connected to in-memory MongoDB instance');
    return { mode: 'memory', uri };
  }

  await mongoose.connect(mongoUri);
  console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
  return { mode: 'uri', uri: mongoUri };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
